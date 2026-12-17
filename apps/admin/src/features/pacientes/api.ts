import type { ClienteSupabase, Especie, Fila, SexoMascota } from '@ojosdecielo/db';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

export interface Paciente {
  mascota_id: string;
  nombre: string;
  especie: Especie;
  raza: string | null;
  foto_url: string | null;
  fecha_nacimiento: string | null;
  fallecido_en: string | null;
  titular_nombre: string;
  titular_apellido: string;
  titular_telefono: string | null;
  titular_email: string | null;
  cantidad_tutores: number;
}

export type PesoRegistro = Fila<'peso_registro'>;
export type Aplicacion = Fila<'aplicacion'>;
export type Antecedente = Fila<'antecedente'>;
export type Medicacion = Fila<'medicacion_en_curso'>;

export const claves = {
  busqueda: (texto: string) => ['pacientes', texto] as const,
  mascota: (id: string) => ['paciente', id] as const,
  salud: (id: string) => ['paciente', id, 'salud'] as const,
  tutores: (id: string) => ['paciente', id, 'tutores'] as const,
};

export function useBuscarPacientes(supabase: ClienteSupabase, texto: string) {
  return useQuery({
    queryKey: claves.busqueda(texto),
    queryFn: async (): Promise<Paciente[]> => {
      const { data, error } = await supabase.rpc('buscar_pacientes', { p_texto: texto });
      if (error) throw error;
      return data as Paciente[];
    },
    // Mantiene el listado anterior mientras llega el nuevo: sin esto la lista
    // parpadea con cada tecla.
    placeholderData: (previo) => previo,
  });
}

export function usePaciente(supabase: ClienteSupabase, id: string) {
  return useQuery({
    queryKey: claves.mascota(id),
    queryFn: async () => {
      const { data, error } = await supabase.from('mascota').select('*').eq('id', id).single();
      if (error) throw error;
      return data;
    },
  });
}

export interface DatosBasicosPaciente {
  nombre: string;
  especie: Especie;
  raza: string;
  sexo: SexoMascota;
  fecha_nacimiento: string;
  castrado: boolean | null;
  color: string;
  microchip: string;
}

/**
 * Corrección de la ficha básica: nombre mal tipeado, especie equivocada al
 * alta, o un dato que se sabe recién después (si está castrado, un microchip
 * que se le puso más tarde).
 *
 * RLS ya deja editar `mascota` a cualquiera del personal (recepción incluida):
 * es un dato administrativo, no un acto clínico como el peso o una vacuna.
 */
export function useActualizarPaciente(supabase: ClienteSupabase, id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (d: DatosBasicosPaciente): Promise<void> => {
      const { error } = await supabase
        .from('mascota')
        .update({
          nombre: d.nombre.trim(),
          especie: d.especie,
          raza: d.raza.trim() || null,
          sexo: d.sexo,
          fecha_nacimiento: d.fecha_nacimiento || null,
          castrado: d.castrado,
          color: d.color.trim() || null,
          microchip: d.microchip.trim() || null,
        })
        .eq('id', id);
      if (error) throw new Error(error.message);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: claves.mascota(id) }),
  });
}

/**
 * Archiva un paciente sin perder su historia clínica (`archivado_en`).
 * La RPC cancela también los recordatorios pendientes.
 */
export function useArchivarPaciente(supabase: ClienteSupabase) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (mascotaId: string): Promise<void> => {
      const { error } = await supabase.rpc('archivar_mascota', { p_mascota_id: mascotaId });
      if (error) throw new Error(error.message);
    },
    onSuccess: (_r, mascotaId) => {
      void qc.invalidateQueries({ queryKey: ['pacientes'] });
      void qc.invalidateQueries({ queryKey: claves.mascota(mascotaId) });
      void qc.invalidateQueries({ queryKey: ['internaciones', 'activas'] });
      void qc.invalidateQueries({ queryKey: ['internaciones', 'con-saldo'] });
    },
  });
}

export interface ContactoPaciente {
  id: string;
  perfil_id: string | null;
  registrado: boolean;
  rol_tutor: 'titular' | 'tutor' | null;
  nombre: string;
  apellido: string | null;
  email: string | null;
  telefono: string | null;
  dni: string | null;
  direccion: string | null;
}

/**
 * Los contactos del paciente: tutores con cuenta y el contacto suelto de quien
 * todavía no la tiene, en una sola lista.
 *
 * No usa `tutores_de_mascota()` porque esa la comparte con la app del tutor y
 * no devuelve teléfono ni DNI: sumárselos convertiría la pantalla de «quién
 * accede» en una agenda de contactos ajenos.
 */
export function useTutoresPaciente(supabase: ClienteSupabase, id: string) {
  return useQuery({
    queryKey: claves.tutores(id),
    queryFn: async (): Promise<ContactoPaciente[]> => {
      const { data, error } = await supabase.rpc('contactos_del_paciente', { p_mascota_id: id });
      if (error) throw error;
      return data as ContactoPaciente[];
    },
  });
}

/** Trae las cuatro tablas de salud en paralelo. */
export function useSaludPaciente(supabase: ClienteSupabase, id: string) {
  return useQuery({
    queryKey: claves.salud(id),
    queryFn: async () => {
      const [pesos, aplicaciones, antecedentes, medicacion] = await Promise.all([
        supabase
          .from('peso_registro')
          .select('*')
          .eq('mascota_id', id)
          .order('fecha', { ascending: false }),
        supabase
          .from('aplicacion')
          .select('*')
          .eq('mascota_id', id)
          .order('fecha', { ascending: false }),
        supabase.from('antecedente').select('*').eq('mascota_id', id).eq('activo', true),
        supabase
          .from('medicacion_en_curso')
          .select('*')
          .eq('mascota_id', id)
          .order('desde', { ascending: false }),
      ]);

      const error = pesos.error ?? aplicaciones.error ?? antecedentes.error ?? medicacion.error;
      if (error) throw error;

      return {
        pesos: (pesos.data ?? []) as PesoRegistro[],
        aplicaciones: (aplicaciones.data ?? []) as Aplicacion[],
        antecedentes: (antecedentes.data ?? []) as Antecedente[],
        medicacion: (medicacion.data ?? []) as Medicacion[],
      };
    },
  });
}

type TablaVerificable = 'peso_registro' | 'aplicacion' | 'antecedente' | 'medicacion_en_curso';

export function useVerificarRegistro(supabase: ClienteSupabase, mascotaId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ tabla, id }: { tabla: TablaVerificable; id: string }): Promise<void> => {
      const { error } = await supabase.rpc('verificar_registro', { p_tabla: tabla, p_id: id });
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: claves.salud(mascotaId) }),
  });
}

export interface DatosCuentaTutor {
  email: string;
  password: string;
  nombre: string;
  apellido: string;
  mascota_id: string;
}

/**
 * Crea la cuenta (email + contraseña) de un tutor desde el panel.
 *
 * Va por Edge Function y no por RPC: el alta del usuario de auth necesita
 * `service_role`, que nunca sale del navegador.
 */
export function useCrearCuentaTutor(supabase: ClienteSupabase, mascotaId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (d: DatosCuentaTutor): Promise<string> => {
      const { data, error } = await supabase.functions.invoke<{
        resultado: string;
        error?: string;
        aviso?: string;
      }>('crear-tutor', { body: d });

      if (error) {
        const contexto = (error as { context?: unknown }).context;
        let detalle: string | null = null;
        if (contexto instanceof Response) {
          try {
            detalle = ((await contexto.json()) as { error?: string }).error ?? null;
          } catch {
            detalle = null;
          }
        }
        throw new Error(detalle ?? 'No pudimos crear la cuenta');
      }
      if (!data) throw new Error('No pudimos crear la cuenta');
      return data.aviso ?? data.resultado;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: claves.tutores(mascotaId) });
      void qc.invalidateQueries({ queryKey: ['contacto', mascotaId] });
    },
  });
}
