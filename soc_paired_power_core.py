"""
Core estadístico de Ruuts Sampling Calculator (sin app ni cliente).

==============================================================================
CÓMO EJECUTAR
==============================================================================

Requisito: Python 3.9+ (solo la librería estándar; no hay pip install).

1. Abrí una terminal en la carpeta de este archivo.
2. Corré:

      python3 soc_paired_power_core.py

   En Windows, a veces es:

      python soc_paired_power_core.py

3. Deberías ver, con los valores por defecto de la app:

      δ = 3.0 t C/ha  =  11.000 t CO2-eq/ha
      n = 54   potencia(n) = 0.8057   potencia(n-1) = 0.7984

Para probar OTROS números, editá el diccionario `params` al final del archivo
(sección "EJEMPLO") y volvé a ejecutar. O importalo desde otro script:

      from soc_paired_power_core import calculate_sample_size, calculate_power

      n = calculate_sample_size(
          mu_1=40, mu_2=43, sigma_1=12.35, sigma_2=12.35,
          rho=0.8, sigma_delta=0, alpha=0.05, target_power=0.8,
      )

==============================================================================
QUÉ CALCULA (paso a paso)
==============================================================================

Diseño: mismos puntos en baseline (t1) y follow-up (t2)  →  pareado.

Test bilateral de la media de las diferencias, con aproximación normal (z)
al t pareado. No usa t de Student (df = n−1) ni muestreo estratificado.

  H0:  μ2 − μ1 = 0     (no hay cambio de SOC)
  H1:  μ2 − μ1 ≠ 0     (hay cambio)

Inputs (unidades de SOC: t C/ha):

  μ1, μ2     medias de SOC en t1 y t2
  σ1, σ2     desvíos espaciales en t1 y t2
  ρ          correlación entre el mismo punto en t1 y t2 (0 a 1)
  σδ         error de laboratorio de UNA medición
  α          significancia (típicamente 0.05)
  1−β        potencia objetivo (típicamente 0.80)
  n          cantidad de puntos (cuando se pide potencia, no n)

Paso 1 — tamaño del efecto a detectar

  δ = |μ2 − μ1|

Paso 2 — variancia de una diferencia pareada

  σd² = σ1² + σ2² − 2 ρ σ1 σ2 + 2 σδ²

  El término 2ρσ1σ2 baja la variancia si los puntos están correlacionados.
  El 2 σδ² es el error de lab en t1 MÁS el de t2 (independientes).

Paso 3 — error estándar de la media de las diferencias

  SE = sqrt(σd² / n)

Paso 4 — cuantiles normales

  z_{α/2}  = Φ^{-1}(1 − α/2)     ≈ 1.96 si α = 0.05  (listón del test)
  z_{1−β}  = Φ^{-1}(potencia)    ≈ 0.84 si potencia = 0.80

Paso 5 — tamaño de muestra (fórmula cerrada)

  n = ceil( (z_{α/2} + z_{1−β})²  σd²  /  δ² )

  Después se sube o baja n de a 1 hasta el menor entero cuya potencia
  real (paso 6) sea ≥ la potencia pedida.

Paso 6 — potencia para un n dado

  λ = δ / SE
  potencia = 1 − Φ(z_{α/2} − λ) + Φ(−z_{α/2} − λ)

Referencias: Cohen (1988) cap. 2; Chow, Shao & Wang (2008).
"""

from __future__ import annotations

import math

# Factor de conversión de masa: 1 t C  →  44/12 ≈ 3.67 t CO2-eq
# (12 g/mol C, 44 g/mol CO2). Solo se usa para mostrar el δ en CO2-eq.
SOC_TO_CO2EQ = 44.0 / 12.0


def normal_cdf(x: float) -> float:
    """
    Función de distribución acumulada de la normal estándar: Φ(x) = P(Z ≤ x).

    Aproximación de Abramowitz & Stegun 26.2.17 (idéntica a la de la app).
    No hace falta SciPy; el error es ~ 10^{-5}, suficiente para n entero.
    """
    t = 1.0 / (1.0 + 0.2316419 * abs(x))
    d = 0.3989423 * math.exp(-x * x / 2.0)
    prob = d * t * (
        0.3193815
        + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274)))
    )
    # La fórmula aproxima la cola derecha; simetría para x negativo.
    return 1.0 - prob if x > 0 else prob


def normal_inverse(p: float) -> float:
    """
    Inversa de Φ: dado p, devuelve z tal que Φ(z) = p.

    Ejemplos: Φ^{-1}(0.975) ≈ 1.96,  Φ^{-1}(0.80) ≈ 0.84.
    Aproximación A&S 26.2.23 (idéntica a la de la app).
    """
    if p <= 0.0 or p >= 1.0:
        raise ValueError("Probability must be between 0 and 1")

    c0, c1, c2 = 2.515517, 0.802853, 0.010328
    d1, d2, d3 = 1.432788, 0.189269, 0.001308

    if p > 0.5:
        t = math.sqrt(-2.0 * math.log(1.0 - p))
        return t - (c0 + c1 * t + c2 * t * t) / (1.0 + d1 * t + d2 * t * t + d3 * t * t * t)

    t = math.sqrt(-2.0 * math.log(p))
    return -(t - (c0 + c1 * t + c2 * t * t) / (1.0 + d1 * t + d2 * t * t + d3 * t * t * t))


def difference_variance(sigma_1: float, sigma_2: float, rho: float, sigma_delta: float) -> float:
    """
    Variancia de la diferencia en un punto: Var(SOC2 − SOC1) = σd².

    σ1² + σ2²     variancia espacial en cada fecha
    − 2 ρ σ1 σ2   covarianza (el pareado ayuda: ρ alto → hace falta menos n)
    + 2 σδ²       error de lab en t1 y otra vez en t2
    """
    return (
        sigma_1 * sigma_1
        + sigma_2 * sigma_2
        - 2.0 * rho * sigma_1 * sigma_2
        + 2.0 * sigma_delta * sigma_delta
    )


def standard_error(
    sigma_1: float, sigma_2: float, rho: float, sigma_delta: float, n: int
) -> float:
    """
    Error estándar de la media de las n diferencias: SE = sqrt(σd² / n).

    Más puntos → SE más chico → más fácil rechazar H0 si el cambio es real.
    """
    return math.sqrt(difference_variance(sigma_1, sigma_2, rho, sigma_delta) / n)


def calculate_power(
    mu_1: float,
    mu_2: float,
    sigma_1: float,
    sigma_2: float,
    rho: float,
    sigma_delta: float,
    alpha: float,
    n_samples: int,
) -> float:
    """
    Probabilidad de detectar el cambio δ si usás n_samples puntos.

    1. δ = |μ2 − μ1|
    2. SE = sqrt(σd² / n)
    3. z_alpha = Φ^{-1}(1 − α/2)   umbral bilateral
    4. λ = δ / SE                  cuántos SE entra el efecto
    5. potencia de dos colas:

         1 − Φ(z_alpha − λ) + Φ(−z_alpha − λ)

    Devuelve un número entre 0 y 1 (p. ej. 0.81 = 81%).
    """
    delta = abs(mu_2 - mu_1)
    se = standard_error(sigma_1, sigma_2, rho, sigma_delta, n_samples)
    z_alpha = normal_inverse(1.0 - alpha / 2.0)

    # Sin ruido y con efecto: siempre se detecta. Sin efecto: potencia = α.
    if se == 0.0:
        return 1.0 if delta > 0.0 else alpha

    ncp = delta / se
    power = 1.0 - normal_cdf(z_alpha - ncp) + normal_cdf(-z_alpha - ncp)
    return max(0.0, min(1.0, power))


def calculate_sample_size(
    mu_1: float,
    mu_2: float,
    sigma_1: float,
    sigma_2: float,
    rho: float,
    sigma_delta: float,
    alpha: float,
    target_power: float,
) -> int:
    """
    Menor n (puntos pareados) con potencia ≥ target_power.

    1. Si μ1 = μ2 no hay efecto → error (n iría a infinito).
    2. Semilla con la fórmula cerrada:
           n = ceil( (z_alpha + z_beta)² σd² / δ² )
    3. Subir de a 1 si la potencia de dos colas todavía no llega.
    4. Bajar de a 1 mientras n−1 siga cumpliendo, para no pasarse.

    El n es por ronda (mismos puntos en t1 y t2). En campo: 2n muestras de lab.
    """
    delta = abs(mu_2 - mu_1)
    if delta < 1e-12:
        raise ValueError("Baseline and target SOC must differ to calculate sample size")

    z_alpha = normal_inverse(1.0 - alpha / 2.0)  # ≈ 1.96 si α = 0.05
    z_beta = normal_inverse(target_power)        # ≈ 0.84 si potencia = 0.80
    sigma_d2 = difference_variance(sigma_1, sigma_2, rho, sigma_delta)

    n = max(1, math.ceil((z_alpha + z_beta) ** 2 * sigma_d2 / (delta * delta)))

    # La fórmula cerrada ignora la cola lejana del test bilateral;
    # estos dos bucles dejan el menor n cuya potencia REAL es suficiente.
    while (
        calculate_power(mu_1, mu_2, sigma_1, sigma_2, rho, sigma_delta, alpha, n)
        < target_power
    ):
        n += 1

    while n > 1 and (
        calculate_power(mu_1, mu_2, sigma_1, sigma_2, rho, sigma_delta, alpha, n - 1)
        >= target_power
    ):
        n -= 1

    return n


# ------------------------------------------------------------------------------
# EJEMPLO — se corre solo con:  python3 soc_paired_power_core.py
# Editá `params` y volvé a ejecutar para otro escenario.
# ------------------------------------------------------------------------------
if __name__ == "__main__":
    # Valores por defecto de la app (SOC en t C/ha).
    params = dict(
        mu_1=40.0,          # SOC medio en baseline
        mu_2=43.0,          # SOC medio esperado en follow-up  (δ = 3)
        sigma_1=12.35,      # desvío espacial t1
        sigma_2=12.35,      # desvío espacial t2
        rho=0.8,            # correlación pareada
        sigma_delta=0.0,    # error de lab de una medición (0 = ignorado)
        alpha=0.05,         # 5% de falsos positivos
        target_power=0.8,   # detectar el cambio 8 de cada 10 veces
    )

    # 1) ¿cuántos puntos hacen falta?
    n = calculate_sample_size(**params)

    # 2) ¿qué potencia tiene ese n, y el n anterior? (el anterior debe quedar < 0.80)
    power_args = {k: v for k, v in params.items() if k != "target_power"}
    power_n = calculate_power(**power_args, n_samples=n)
    power_n1 = calculate_power(**power_args, n_samples=n - 1)

    delta_c = abs(params["mu_2"] - params["mu_1"])

    print(f"δ = {delta_c} t C/ha  =  {delta_c * SOC_TO_CO2EQ:.3f} t CO2-eq/ha")
    print(f"n = {n}   potencia(n) = {power_n:.4f}   potencia(n-1) = {power_n1:.4f}")
    print("esperado con estos defaults: n = 54, potencia ≈ 0.806")
