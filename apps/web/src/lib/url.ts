/**
 * Normaliza una URL base que viene de una variable de entorno: sin espacios y
 * sin barras finales, para poder concatenar rutas con `${base}/instalar` sin
 * terminar en `//instalar`. Devuelve `undefined` si no hay nada útil.
 */
export function normalizarUrlBase(valor: string | undefined): string | undefined {
  const limpia = valor?.trim().replace(/\/+$/, '');
  return limpia ? limpia : undefined;
}

/** `https://host/ruta` → `host/ruta`. Es el texto que se imprime en el cartel. */
export function sinProtocolo(url: string): string {
  return url.replace(/^https?:\/\//, '');
}
