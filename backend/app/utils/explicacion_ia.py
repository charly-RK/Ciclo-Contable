"""
Generación de explicaciones textuales basadas en los 6 indicadores financieros
y la probabilidad de fraude calculada por el modelo de ML.

Indicadores analizados (alineados con el Excel Orillas del Zamora):
  1. Liquidez Corriente  = Activo Corriente / Pasivo Corriente
  2. Prueba Ácida        = (Activo Corriente - Inventarios) / Pasivo Corriente
  3. Nivel Endeudamiento = Pasivo Total / Activo Total
  4. Margen Neto         = Utilidad (Pérdida) Neta / Ingresos Totales
  5. ROE                 = Utilidad (Pérdida) Neta / Patrimonio Total
  6. Rotación de Activos = Ingresos Totales / Activo Total

Umbrales de referencia para cooperativas de servicios:
  - Liquidez Corriente:  < 1.0 = crítico | 1.0–1.5 = ajustado | > 4.0 = exceso
  - Prueba Ácida:        < 0.5 = crítico | ≥ 1.0 = sano
  - Nivel Endeudamiento: > 0.60 = alto | > 0.40 = moderado-alto | < 0.30 = saludable
  - Margen Neto:         < 0 = pérdida | 0–0.10 = ajustado | > 0.30 = muy alto
  - ROE:                 < 0 = pérdida | < 0.05 = bajo | > 0.15 = bueno
  - Rotación de Activos: < 0.05 = baja (activos ociosos) | > 0.20 = activa
"""


def generar_explicacion_ia(ratios: dict, probabilidad: float) -> str:
    """
    Genera una explicación detallada con interpretación y significado de cada
    indicador, alineada con la lógica del Excel y la hoja FRAUDE.

    Args:
        ratios: Diccionario con claves que pueden ser 'Liquidez Corriente',
                'Prueba Acida', 'Nivel de Endeudamiento', 'Margen Neto',
                'ROE', 'Rotacion Activos'  — o sus equivalentes snake_case
                ('liquidez_corriente', etc.) para compatibilidad con el módulo
                modelo_fraude_utils.
        probabilidad: Probabilidad de fraude entre 0.0 y 1.0.

    Returns:
        Texto completo de la explicación.
    """

    # --- Normalización de claves (soporta snake_case y Title Case) ---
    _alias = {
        'liquidez_corriente':    'Liquidez Corriente',
        'prueba_acida':          'Prueba Acida',
        'nivel_endeudamiento':   'Nivel de Endeudamiento',
        'margen_neto':           'Margen Neto',
        'roe':                   'ROE',
        'rotacion_activos':      'Rotacion Activos',
    }
    r = {}
    for k, v in ratios.items():
        key = _alias.get(k.lower().replace(' ', '_'), k)
        r[key] = float(v) if v is not None else 0.0

    lc  = r.get('Liquidez Corriente', 0.0)
    pa  = r.get('Prueba Acida', 0.0)
    ne  = r.get('Nivel de Endeudamiento', 0.0)
    mn  = r.get('Margen Neto', 0.0)
    roe = r.get('ROE', 0.0)
    ra  = r.get('Rotacion Activos', 0.0)

    # --- Nivel de riesgo global ---
    if probabilidad >= 0.70:
        nivel_riesgo = "ALTO"
    elif probabilidad >= 0.40:
        nivel_riesgo = "MEDIO"
    else:
        nivel_riesgo = "BAJO"

    lineas = []
    lineas.append(
        f"Nivel de riesgo detectado: {nivel_riesgo} ({probabilidad * 100:.1f}%). "
       
    )

    # ── 1. Liquidez Corriente ─────────────────────────────────────────────────
    lineas.append(f"\n1. LIQUIDEZ CORRIENTE: {lc:.4f}")
    if lc < 1.0:
        lineas.append(
            f"   Interpretación: La entidad cuenta con apenas ${lc:.2f} para cubrir cada $1,00 de sus "
            f"obligaciones a corto plazo."
        )
        lineas.append(
            "   Significado: Existe incapacidad de pago inmediata. La cooperativa no tiene suficiente "
            "flujo de caja para cumplir con sus deudas pendientes, lo que indica capital de trabajo "
            "negativo y un riesgo inminente de cese de pagos. ⚠️ ALERTA"
        )
    elif lc > 4.0:
        lineas.append(
            f"   Interpretación: La cooperativa tiene ${lc:.2f} en activos corrientes por cada $1,00 "
            f"que debe pagar a corto plazo."
        )
        lineas.append(
            "   Significado: Capacidad de pago excesiva. Aunque elimina el riesgo de insolvencia, "
            "podría indicar activos ociosos o acumulación inusual de efectivo que merece revisión."
        )
    elif lc >= 1.0 and lc <= 1.5:
        lineas.append(
            f"   Interpretación: La cooperativa tiene ${lc:.2f} en activos corrientes por cada $1,00 "
            f"de deuda a corto plazo. Está en el punto de equilibrio justo."
        )
        lineas.append(
            "   Significado: Puede cumplir con sus obligaciones, pero sin margen de maniobra. "
            "Cualquier retraso en los ingresos podría generar problemas de pago inmediatos."
        )
    else:
        lineas.append(
            f"   Interpretación: La cooperativa dispone de ${lc:.2f} por cada dólar de deuda corriente."
        )
        lineas.append("   Significado: Liquidez adecuada con capacidad suficiente para cubrir obligaciones a corto plazo.")

    # ── 2. Prueba Ácida ───────────────────────────────────────────────────────
    lineas.append(f"\n2. PRUEBA ÁCIDA: {pa:.4f}")
    if pa < 0.5:
        lineas.append(
            f"   Interpretación: Excluyendo inventarios, la capacidad de pago cae a ${pa:.2f} por cada dólar adeudado."
        )
        lineas.append(
            "   Significado: Dependencia crítica de la venta de inventarios para cubrir deudas. "
            "Los activos más líquidos no alcanzan para sanear los pasivos corrientes. ⚠️ ALERTA"
        )
    elif abs(lc - pa) < 0.02:
        lineas.append(
            f"   Interpretación: El resultado ({pa:.2f}) es prácticamente idéntico a la liquidez "
            f"corriente porque no existen inventarios significativos (empresa de servicios)."
        )
        lineas.append(
            "   Significado: La liquidez es 'real' y líquida al instante: casi todos los activos "
            "corrientes son efectivo o cuentas por cobrar inmediatas."
        )
    elif pa < 1.0:
        lineas.append(
            f"   Interpretación: Al excluir inventarios, dispone de ${pa:.2f} en activos líquidos "
            f"por cada dólar adeudado."
        )
        lineas.append(
            "   Significado: Confirma que los activos más líquidos no alcanzan totalmente para "
            "cubrir los pasivos corrientes. La diferencia con la liquidez corriente refleja la "
            "dependencia de inventarios o pagos anticipados."
        )
    else:
        lineas.append(
            f"   Interpretación: Con ${pa:.2f} de activos líquidos por cada $1,00 de deuda, "
            f"la posición es sólida incluso sin contar inventarios."
        )
        lineas.append("   Significado: Buena capacidad de pago inmediata sin depender de existencias.")

    # ── 3. Nivel de Endeudamiento ─────────────────────────────────────────────
    porcentaje_ne = ne * 100
    lineas.append(f"\n3. NIVEL DE ENDEUDAMIENTO: {ne:.4f} ({porcentaje_ne:.2f}%)")
    if ne > 0.60:
        lineas.append(
            f"   Interpretación: El {porcentaje_ne:.2f}% de los activos de la cooperativa está "
            f"financiado por deudas externas."
        )
        lineas.append(
            "   Significado: Endeudamiento muy alto. La cooperativa ha cedido el control de la mayor "
            "parte de su patrimonio a acreedores externos. Su capacidad para obtener nuevos créditos "
            "es prácticamente nula. ⚠️ ALERTA"
        )
    elif ne > 0.40:
        lineas.append(
            f"   Interpretación: El {porcentaje_ne:.2f}% de los activos está financiado por deudas externas."
        )
        lineas.append(
            "   Significado: Nivel de deuda moderado-alto y en crecimiento. Casi la mitad del negocio "
            "ya no pertenece a los socios. Si la tendencia continúa, la solvencia estará en riesgo."
        )
    elif ne < 0.01:
        lineas.append(
            f"   Interpretación: Solo el {porcentaje_ne:.2f}% de los activos está financiado por terceros."
        )
        lineas.append(
            "   Significado: Endeudamiento prácticamente inexistente. La cooperativa se financia "
            "totalmente con recursos propios y no depende de bancos ni acreedores externos."
        )
    else:
        lineas.append(
            f"   Interpretación: El {porcentaje_ne:.2f}% de los activos totales pertenece a acreedores; "
            f"el resto es capital de los socios."
        )
        lineas.append(
            "   Significado: Nivel de deuda bajo y saludable. La cooperativa tiene estructura "
            "patrimonial sólida y capacidad de apalancamiento si decidiera expandirse."
        )

    # ── 4. Margen Neto ────────────────────────────────────────────────────────
    porcentaje_mn = mn * 100
    lineas.append(f"\n4. MARGEN NETO: {mn:.4f} ({porcentaje_mn:.2f}%)")
    if mn < 0:
        lineas.append(
            f"   Interpretación: Por cada dólar de ingreso, la cooperativa pierde ${abs(mn):.2f}."
        )
        lineas.append(
            "   Significado: El negocio opera a pérdida neta. Los costos y gastos superan a los "
            "ingresos generados. No se generan excedentes para los socios y el patrimonio se está "
            "consumiendo para cubrir las pérdidas. ⚠️ ALERTA MÁXIMA"
        )
    elif mn > 0.30:
        lineas.append(
            f"   Interpretación: Por cada dólar que ingresa, ${mn:.2f} ({porcentaje_mn:.1f}%) "
            f"queda como utilidad neta después de todos los gastos."
        )
        lineas.append(
            "   Significado: Margen excepcionalmente alto para una cooperativa de servicios. "
            "Si bien es favorable, un margen superior al 30% es atípico y podría requerir "
            "verificación de la integridad de los ingresos registrados."
        )
    elif mn > 0.10:
        lineas.append(
            f"   Interpretación: Por cada dólar de ingreso, ${mn:.2f} se convierte en utilidad neta."
        )
        lineas.append(
            "   Significado: Rentabilidad sana. El modelo de negocio es eficiente y genera "
            "excedentes razonables para los socios."
        )
    else:
        lineas.append(
            f"   Interpretación: Por cada dólar de ingreso, solo ${mn:.2f} ({porcentaje_mn:.1f}%) "
            f"se convierte en utilidad neta."
        )
        lineas.append(
            "   Significado: Rentabilidad ajustada, común en cooperativas donde se prioriza el "
            "beneficio del socio sobre la acumulación de excedentes. Deja poco margen para fondos "
            "de reserva ante emergencias."
        )

    # ── 5. ROE (Rentabilidad sobre el Patrimonio) ─────────────────────────────
    porcentaje_roe = roe * 100
    lineas.append(f"\n5. ROE (Rentabilidad sobre Patrimonio): {roe:.4f} ({porcentaje_roe:.2f}%)")
    if roe < 0:
        lineas.append(
            f"   Interpretación: Por cada $100 aportados por los socios, la cooperativa pierde "
            f"${abs(porcentaje_roe):.2f}."
        )
        lineas.append(
            "   Significado: El capital de los socios está siendo destruido. La pérdida reduce "
            "el patrimonio neto período tras período. ⚠️ ALERTA"
        )
    elif roe < 0.05:
        lineas.append(
            f"   Interpretación: Por cada $100 de patrimonio, se generan ${porcentaje_roe:.2f} de utilidad."
        )
        lineas.append(
            "   Significado: Rentabilidad muy baja para los socios. Aunque no hay pérdida, los "
            "recursos propios no producen rendimiento significativo."
        )
    else:
        lineas.append(
            f"   Interpretación: Por cada $100 invertidos por los socios, se obtienen "
            f"${porcentaje_roe:.2f} de utilidad neta."
        )
        lineas.append(
            "   Significado: El patrimonio de los socios genera rendimiento positivo y sostenible."
        )

    # ── 6. Rotación de Activos ────────────────────────────────────────────────
    lineas.append(f"\n6. ROTACIÓN DE ACTIVOS: {ra:.4f}")
    if ra < 0.02:
        lineas.append(
            f"   Interpretación: Por cada dólar en activos, se generan solo ${ra:.4f} de ingresos."
        )
        lineas.append(
            "   Significado: Los activos son muy poco productivos en relación a los ingresos. "
            "Esto es común en cooperativas con alto valor en propiedades (activos no corrientes), "
            "pero una rotación muy baja puede indicar activos sobredimensionados o subutilizados."
        )
    elif ra > 0.20:
        lineas.append(
            f"   Interpretación: Por cada dólar en activos se generan ${ra:.4f} de ingresos."
        )
        lineas.append(
            "   Significado: Los activos generan ingresos de manera eficiente. La cooperativa "
            "aprovecha bien sus recursos disponibles."
        )
    else:
        lineas.append(
            f"   Interpretación: Por cada dólar en activos se generan ${ra:.4f} de ingresos."
        )
        lineas.append(
            "   Significado: Rotación moderada, típica de cooperativas de servicios con alta "
            "inversión en propiedad planta y equipo."
        )

    # ── Conclusión y señales de fraude ────────────────────────────────────────
    lineas.append("\n--- CONCLUSIÓN DEL ANÁLISIS ---")
    senales_fraude = []
    if lc < 1.0 and mn < 0 and ne > 0.40:
        senales_fraude.append(
            "Combinación crítica: liquidez insuficiente + pérdida operativa + endeudamiento creciente. "
            "Patrón consistente con vaciado patrimonial o desvío de fondos."
        )
    if mn < -0.10:
        senales_fraude.append(
            "Caída severa del margen neto: sugiere registro de gastos ficticios (honorarios, "
            "reparaciones o compras inexistentes) o sub-declaración de ingresos."
        )
    if ne > 0.60 and roe < 0:
        senales_fraude.append(
            "Alto endeudamiento con retorno negativo para el socio: posible uso indebido de "
            "préstamos institucionales en beneficio personal."
        )
    if ra < 0.02 and lc < 1.0:
        senales_fraude.append(
            "Activos elevados pero ingresos mínimos con liquidez crítica: puede indicar "
            "activos sobrevalorados o desaparición de efectivo recaudado."
        )

    if senales_fraude:
        lineas.append("Señales de alerta identificadas:")
        for s in senales_fraude:
            lineas.append(f"  • {s}")
    elif probabilidad < 0.40:
        lineas.append(
            "Los indicadores financieros se encuentran dentro de rangos normales y consistentes. "
            "No se detectan señales de alerta significativas."
        )
    else:
        lineas.append(
            "Aunque los ratios individuales no muestran desviaciones extremas en todos los casos, "
            "la combinación de factores detectada por el modelo predictivo sugiere patrones inusuales "
            "que ameritan una revisión documental detallada."
        )

    return "\n".join(lineas)