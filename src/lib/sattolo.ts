/**
 * Algoritmo de Sattolo.
 *
 * Baraja una lista aplicando intercambios contra elementos *anteriores*
 * (nunca contra sí mismos). El resultado es siempre una permutación
 * cíclica única, la base perfecta para un amigo invisible:
 *
 *   - nadie se saca a sí mismo;
 *   - no se forman subgrupos cerrados que se regalan solo entre ellos;
 *   - todas las personas quedan conectadas en una misma cadena.
 *
 * Los (n - 1)! resultados posibles son equiprobables.
 */
export function sattolo<T>(items: readonly T[]): T[] {
  const result = [...items]

  for (let i = result.length - 1; i > 0; i -= 1) {
    // j siempre está en [0, i): nunca elegimos el propio índice.
    const j = randomBelow(i)
    const current = result[i]
    result[i] = result[j]
    result[j] = current
  }

  return result
}

/**
 * Entero uniforme en [0, maxExclusive) usando el generador criptográfico
 * del navegador y rechazo de muestras para evitar el sesgo del módulo.
 */
function randomBelow(maxExclusive: number): number {
  const cryptoApi = globalThis.crypto

  if (cryptoApi && typeof cryptoApi.getRandomValues === 'function') {
    const range = 0x1_0000_0000
    const limit = range - (range % maxExclusive)
    const buffer = new Uint32Array(1)
    let value = 0

    do {
      cryptoApi.getRandomValues(buffer)
      value = buffer[0]
    } while (value >= limit)

    return value % maxExclusive
  }

  // Respaldo para entornos sin Web Crypto.
  return Math.floor(Math.random() * maxExclusive)
}
