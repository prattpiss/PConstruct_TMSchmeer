/* ============================================================
   ECONOMICS TOOL HELP CONTENT — Finanzökonomik
   ============================================================
   Detailed explanations for each economics/finance tool.
   Format: tool ID → long-form help text with ━━ sections.
   Rendered via the InfoTip + SectionedHelpContent components.
   ============================================================ */

export const ECON_HELP: Record<string, string> = {

  // ══════════════════════════════════════════════════════════
  // PORTFOLIOOPTIMIERUNG
  // ══════════════════════════════════════════════════════════

  'econ-60': `Markowitz Mean-Variance-Optimierung — findet die optimale Gewichtung von Assets zur Maximierung der Rendite bei gegebenem Risiko.

━━ KONZEPT
Harry Markowitz (1952) zeigte, dass nicht die Einzelrisiken, sondern die Kovarianzstruktur aller Assets die Portfoliovarianz bestimmt. Die Effizienzgrenze ist die Menge aller Portfolios mit minimaler Varianz bei gegebener Rendite.

━━ FORMEL
$$\\sigma_P^2 = \\mathbf{w}^\\top \\Sigma \\mathbf{w}, \\quad E[R_P] = \\mathbf{w}^\\top \\boldsymbol{\\mu}$$
$$\\min_\\mathbf{w} \\; \\mathbf{w}^\\top \\Sigma \\mathbf{w} \\quad \\text{s.t.} \\quad \\mathbf{w}^\\top \\mathbf{1} = 1, \\; \\mathbf{w}^\\top \\boldsymbol{\\mu} = \\mu_0$$

━━ PARAMETER
• **Asset-Renditevariablen**: Renditereihen der Assets (mind. 2). Tägliche, wöchentliche oder monatliche Returns.
• **Optimierungsmethode**: Analytisch (exakt, schnell), Gradient (iterativ), Monte Carlo (stochastisch), Brute Force (Rastersuche).
• **Risikofreier Zins (rf)**: Für die Sharpe Ratio. Typisch: 0–5% p.a. (als Dezimalzahl eingeben, z.B. 0.02).
• **Min/Max Gewicht**: Gewichtsbeschränkungen pro Asset. 0–1 = Long-only, −1–1 = mit Leerverkäufen.

━━ PARAMETEREMPFEHLUNG
• **rf**: Aktueller 3-Monats-Staatsanleihenzins (z.B. Euribor 3M oder US T-Bill). Annualisiert als Dezimalzahl.
• **Methode**: Analytisch für ≤ 10 Assets, Monte Carlo für > 10 Assets oder komplexe Nebenbedingungen.
• **Schrittweite (Brute Force)**: 0.05 (5%) für Übersicht, 0.01 (1%) für Präzision. Achtung: Rechenzeit steigt exponentiell mit Anzahl Assets.
• **Gewichte**: Long-only (0–1) für konservative Portfolios, −0.3–1 für limitierte Leerverkäufe.

━━ INTERPRETATION
• Punkte auf der Effizienzgrenze dominieren alle darunter liegenden Portfolios.
• Das Tangentialportfolio (Max-Sharpe) liegt dort, wo die Kapitalmarktlinie die Grenze berührt.
• Die Kovarianzmatrix muss stabil sein — bei wenigen Datenpunkten (< 2× Assets) können Schätzfehler dominieren.`,

  'econ-61': `Minimum-Varianz-Portfolio (MVP) — das Portfolio mit der geringsten Gesamtvolatilität.

━━ KONZEPT
Das MVP ist der linkste Punkt auf der Effizienzgrenze. Es minimiert die Portfoliovarianz unabhängig von der erwarteten Rendite. Es eignet sich für extrem risikoscheue Investoren.

━━ FORMEL
$$\\mathbf{w}_{MVP} = \\frac{\\Sigma^{-1} \\mathbf{1}}{\\mathbf{1}^\\top \\Sigma^{-1} \\mathbf{1}}$$

━━ PARAMETER
• **Asset-Renditevariablen**: Renditereihen der Assets (mind. 2).
• **Optimierungsmethode**: Analytisch (für die exakte Lösung), oder numerisch bei Gewichtsbeschränkungen.
• **rf**: Wird nur zur Berechnung der Sharpe Ratio des MVP verwendet.

━━ PARAMETEREMPFEHLUNG
• Analytisch ist die bevorzugte Methode, da die Lösung geschlossen existiert.
• Verteilungsannahmen sind nicht nötig — das MVP funktioniert rein varianzbasiert.
• Historische Daten sollten mind. 60 Beobachtungen umfassen für stabile Kovarianzschätzung.

━━ INTERPRETATION
• Das MVP hat die niedrigste Volatilität aller möglichen Portfolios.
• Es ist nicht notwendigerweise das Portfolio mit dem besten Sharpe Ratio.
• Ein MVP mit stark konzentrierten Gewichten deutet auf multikollineare Assets hin.`,

  'econ-62': `Tangentialportfolio — das Portfolio mit der höchsten Sharpe Ratio auf der Effizienzgrenze.

━━ KONZEPT
Das Tangentialportfolio ist der Berührungspunkt der Kapitalmarktlinie (Capital Market Line, CML) mit der Effizienzgrenze. Es bietet die maximale Überrendite pro Einheit Risiko. Laut CAPM sollten alle Investoren Kombinationen aus dem Tangentialportfolio und dem risikofreien Asset halten.

━━ FORMEL
$$\\mathbf{w}_{TP} = \\frac{\\Sigma^{-1} (\\boldsymbol{\\mu} - r_f \\mathbf{1})}{\\mathbf{1}^\\top \\Sigma^{-1} (\\boldsymbol{\\mu} - r_f \\mathbf{1})}$$
$$SR = \\frac{E[R_P] - r_f}{\\sigma_P}$$

━━ PARAMETER
• **Asset-Renditevariablen**: Renditereihen der Assets (mind. 2).
• **Risikofreier Zins (rf)**: Kritisch — bestimmt die Lage des Tangentialpunkts. Muss korrekt annualisiert sein.
• **Min/Max Gewicht**: Gewichtsbeschränkungen ändern den Tangentialpunkt.

━━ PARAMETEREMPFEHLUNG
• **rf**: Aktueller risikofreier Zins, konsistent mit der Datenfrequenz (monatlich → rf/12).
• Ohne Gewichtsbeschränkungen für das theoretische Optimum, mit für die Praxis.

━━ INTERPRETATION
• Die Sharpe Ratio des Tangentialportfolios ist die maximale SR aller Long-only (oder unconstrained) Portfolios.
• Wenn alle erwarteten Überschussrenditen negativ sind, existiert kein sinnvolles Tangentialportfolio.`,

  'econ-63': `Black-Litterman-Modell — kombiniert Marktgleichgewichtsrenditen mit subjektiven Investor-Einschätzungen.

━━ KONZEPT
Fischer Black und Robert Litterman (1992, Goldman Sachs) erweiterten Markowitz um einen Bayesschen Ansatz: Startpunkt sind die impliziten Gleichgewichtsrenditen (aus Marktkapitalisierung), die dann mit subjektiven "Views" des Investors gemischt werden.

━━ FORMEL
$$E[R]_{BL} = [(\\tau \\Sigma)^{-1} + P^\\top \\Omega^{-1} P]^{-1} [(\\tau \\Sigma)^{-1} \\Pi + P^\\top \\Omega^{-1} Q]$$

━━ PARAMETER
• **Asset-Renditevariablen**: Renditereihen der Assets.
• **rf**: Risikofreier Zins für die Gleichgewichtsberechnung.
• **τ (Unsicherheit)**: Skalierungsfaktor für die Unsicherheit der Gleichgewichtsrenditen. Klein (0.01–0.05) = starkes Vertrauen in den Markt; groß (0.1–1) = mehr Gewicht auf eigene Views.

━━ PARAMETEREMPFEHLUNG
• **τ**: Standardwert 0.05 ist üblich. He & Litterman (1999) empfehlen τ = 1/T (T = Stichprobengröße).
• Views werden als relative oder absolute Einschätzungen formuliert (z.B. "Asset A outperformed Asset B um 2% p.a.").
• Ohne Views degeneriert BL zum Marktgleichgewichtsportfolio.

━━ INTERPRETATION
• BL-Gewichte sind stabiler als reine Markowitz-Gewichte, da sie vom Marktgleichgewicht starten.
• Je unsicherer eine View (hohe Varianz in Ω), desto weniger beeinflusst sie die optimalen Gewichte.`,

  'econ-64': `Risk Parity — verteilt Portfolio-Gewichte so, dass jedes Asset gleich viel zum Gesamtrisiko beiträgt.

━━ KONZEPT
Statt Renditen zu prognostizieren (wie bei Markowitz), fokussiert Risk Parity rein auf die Risikostruktur. Jedes Asset soll den gleichen marginalen Risikobeitrag (Risk Contribution, RC) haben.

━━ FORMEL
$$RC_i = w_i \\cdot \\frac{(\\Sigma \\mathbf{w})_i}{\\sigma_P}$$
$$\\text{Ziel: } RC_1 = RC_2 = \\dots = RC_n = \\frac{\\sigma_P}{n}$$

━━ PARAMETER
• **Asset-Renditevariablen**: Renditereihen der Assets (mind. 2).

━━ PARAMETEREMPFEHLUNG
• Keine Renditeprognosen nötig — Risk Parity ist ein rein risikobasierter Ansatz.
• Gut geeignet für langfristige strategische Asset-Allokation.
• Bei sehr unterschiedlichen Volatilitäten (z.B. Aktien vs. Anleihen) resultieren stark ungleiche Gewichte.

━━ INTERPRETATION
• Niedrig-volatile Assets (z.B. Anleihen) erhalten höhere Gewichte als hoch-volatile (z.B. Aktien).
• Risk Parity ist robust gegen Schätzfehler in den erwarteten Renditen.
• Die resultierende Sharpe Ratio ist oft nicht maximal, aber das Portfolio ist gut diversifiziert.`,

  'econ-100': `Portfolio-Modellvergleich — vergleicht verschiedene Optimierungsmodelle und -methoden Seite an Seite.

━━ KONZEPT
Wähle beliebige Kombinationen aus Modellen (Markowitz, MVP, Tangentialportfolio, Black-Litterman, Risk Parity) und Optimierungsmethoden (Analytisch, Gradient, Monte Carlo, Brute Force) und vergleiche die Ergebnisse in einer Übersichtstabelle.

━━ PARAMETER
• **Asset-Renditevariablen**: Gemeinsame Renditereihen für alle Modelle.
• **rf**: Risikofreier Zins (einheitlich für alle Vergleiche).
• **Min/Max Gewicht**: Einheitliche Gewichtsbeschränkungen.
• **Vergleichskonfigurationen**: Über den Slot-Builder auswählbar.

━━ INTERPRETATION
• Vergleiche Sharpe Ratio, Volatilität und Gewichtungen über Modelle hinweg.
• Große Unterschiede deuten auf Sensitivität gegenüber Modellannahmen hin.
• Stabilität der Gewichte über Methoden hinweg ist ein Qualitätsindikator.`,

  // ══════════════════════════════════════════════════════════
  // ASSET PRICING
  // ══════════════════════════════════════════════════════════

  'econ-65': `Capital Asset Pricing Model (CAPM) — schätzt die erwartete Rendite eines Assets basierend auf seinem systematischen Risiko.

━━ KONZEPT
Das CAPM (Sharpe 1964, Lintner 1965) besagt, dass die erwartete Rendite eines Assets eine Funktion seines Beta (systematisches Risiko) und der Marktrisikoprämie ist. Unsystematisches Risiko wird durch Diversifikation eliminiert.

━━ FORMEL
$$E[R_i] = R_f + \\beta_i (E[R_m] - R_f)$$
$$\\beta_i = \\frac{\\text{Cov}(R_i, R_m)}{\\text{Var}(R_m)}$$

━━ PARAMETER
• **Asset-Renditen**: Renditereihen der zu analysierenden Assets. Bei mehreren Assets wird für jedes separat ein β geschätzt.
• **Marktrendite**: Benchmark-Renditereihe (z.B. S&P 500, DAX).
• **rf**: Risikofreier Zins, konsistent mit der Datenfrequenz.

━━ PARAMETEREMPFEHLUNG
• **Marktrendite**: Breit diversifizierter Index (S&P 500, MSCI World). Gleiche Frequenz wie Asset-Daten.
• **rf**: Kurzfristiger Staatsanleihenzins. Bei monatlichen Daten: Jahreszins / 12.
• **Datenlänge**: Mind. 36 Monate für stabiles Beta, idealerweise 60 Monate.
• Beta ist instabil über die Zeit — Rolling-Window-Schätzung (z.B. 36 Monate rollierend) kann Strukturbrüche aufdecken.

━━ INTERPRETATION
• β = 1: Asset bewegt sich mit dem Markt.
• β > 1: Aggressiv — verstärkte Marktbewegungen (z.B. Tech-Aktien).
• β < 1: Defensiv — gedämpfte Marktbewegungen (z.B. Versorger).
• β < 0: Gegenläufig zum Markt (selten, z.B. Gold in Krisenzeiten).
• α > 0 (Jensen's Alpha): Asset hat historisch besser performt als CAPM-Prognose.
• R²: Anteil der Varianz, der durch den Markt erklärt wird.`,

  'econ-66': `Fama-French 3-Faktor-Modell — erweitert das CAPM um Size- und Value-Faktoren.

━━ KONZEPT
Eugene Fama und Kenneth French (1993) zeigten, dass neben dem Marktrisiko auch Unternehmensgröße (SMB) und Buchwert/Marktwert-Verhältnis (HML) systematische Renditekomponenten erklären.

━━ FORMEL
$$R_i - R_f = \\alpha + \\beta_1 (R_m - R_f) + \\beta_2 \\cdot SMB + \\beta_3 \\cdot HML + \\varepsilon$$

━━ PARAMETER
• **Asset-Renditen**: Renditereihe des zu analysierenden Assets.
• **Marktüberschussrendite**: Marktrendite minus risikofreier Zins.
• **SMB (Small Minus Big)**: Rendite-Spread zwischen kleinen und großen Unternehmen.
• **HML (High Minus Low)**: Rendite-Spread zwischen Value- und Growth-Aktien.

━━ PARAMETEREMPFEHLUNG
• Faktordaten sind verfügbar unter: Kenneth French Data Library (mba.tuck.dartmouth.edu).
• Monatliche Daten mit mind. 36 Beobachtungen.
• SMB und HML sollten zur gleichen Region/zum gleichen Markt passen wie das Asset.

━━ INTERPRETATION
• β_SMB > 0: Small-Cap-Exposure (Asset profitiert von der Size-Prämie).
• β_HML > 0: Value-Exposure (Asset verhält sich wie Value-Aktien).
• α ≈ 0: Rendite wird vollständig durch die 3 Faktoren erklärt.`,

  'econ-67': `Fama-French 5-Faktor-Modell — ergänzt das 3-Faktor-Modell um Profitabilität und Investition.

━━ KONZEPT
Fama & French (2015) fügten zwei weitere Faktoren hinzu: RMW (Robust Minus Weak, Profitabilität) und CMA (Conservative Minus Aggressive, Investitionsverhalten).

━━ FORMEL
$$R_i - R_f = \\alpha + \\beta_1 MKT + \\beta_2 SMB + \\beta_3 HML + \\beta_4 RMW + \\beta_5 CMA + \\varepsilon$$

━━ PARAMETER
• **Asset-Renditen**: Renditereihe des Ziel-Assets.
• **MKT, SMB, HML, RMW, CMA**: Fünf Faktor-Zeitreihen.

━━ INTERPRETATION
• Erklärt einen größeren Teil der Renditevariation als FF3.
• β_RMW > 0: Exposure zu profitablen Unternehmen.
• β_CMA > 0: Exposure zu konservativ investierenden Unternehmen.`,

  'econ-68': `Arbitrage Pricing Theory (APT) — flexibles Multi-Faktor-Modell mit frei wählbaren Faktoren.

━━ KONZEPT
Stephen Ross (1976) postulierte, dass Renditen durch mehrere systematische Faktoren erklärt werden. Im Gegensatz zum CAPM werden die Faktoren nicht vorgegeben, sondern empirisch gewählt.

━━ FORMEL
$$E[R_i] = R_f + \\sum_{k=1}^{K} \\beta_{ik} \\lambda_k$$

━━ PARAMETER
• **Asset-Renditen**: Renditereihe des zu analysierenden Assets.
• **Faktorvariablen**: Frei wählbare makroökonomische oder Marktfaktoren (z.B. Inflation, BIP-Wachstum, Ölpreis, Zinsspread).

━━ PARAMETEREMPFEHLUNG
• Faktoren sollten theoretisch begründet und empirisch signifikant sein.
• Typische makroökonomische Faktoren: Inflationsrate, Industrieproduktion, Kreditspreads, Terminspreads.
• Vermeiden: hochkorrelierte Faktoren (Multikollinearität).

━━ INTERPRETATION
• β_k > 0: Positive Exposition gegenüber Faktor k.
• λ_k: Risikoprämie pro Einheit Faktor-Exposure.
• Ein gutes APT-Modell hat hohes R² und ökonomisch interpretierbare Faktoren.`,

  'econ-69': `Jensen's Alpha — misst die Überrendite eines Assets über die CAPM-Prognose hinaus.

━━ KONZEPT
Jensen's Alpha (1968) ist das Interzept der CAPM-Regression. Es zeigt, ob ein Fondsmanager (oder ein Asset) nach Risikoadjustierung Mehrwert geschaffen hat.

━━ FORMEL
$$\\alpha = \\bar{R}_i - [R_f + \\hat{\\beta}(\\bar{R}_m - R_f)]$$

━━ PARAMETER
• **Asset-Renditen**: Renditereihe des zu analysierenden Assets oder Fonds.
• **Marktrendite**: Benchmark-Renditereihe.
• **rf**: Risikofreier Zins.

━━ PARAMETEREMPFEHLUNG
• Gleiche Empfehlungen wie CAPM.
• Für Fonds-Evaluation: Verwende den relevanten Benchmark-Index als Markt.

━━ INTERPRETATION
• α > 0: Systematische Outperformance nach Risikoadjustierung.
• α < 0: Systematische Underperformance.
• Statistisch: t-Test auf α ≠ 0 prüft, ob die Outperformance signifikant ist.`,

  'econ-70': `Treynor Ratio — Rendite pro Einheit systematisches Risiko (Beta).

━━ KONZEPT
Jack Treynor entwickelte dieses Maß als Alternative zur Sharpe Ratio. Statt der gesamten Volatilität wird nur das systematische Risiko (β) als Risikobasis verwendet.

━━ FORMEL
$$T = \\frac{\\bar{R}_P - R_f}{\\beta_P}$$

━━ PARAMETER
• **Asset-Renditen**: Renditereihe des Portfolios.
• **Marktrendite**: Benchmark für die Beta-Schätzung.
• **rf**: Risikofreier Zins.

━━ PARAMETEREMPFEHLUNG
• Sinnvoll nur für gut diversifizierte Portfolios, bei denen unsystematisches Risiko vernachlässigbar ist.
• Vergleich: Sharpe = Rendite/Gesamtrisiko, Treynor = Rendite/Systematisches Risiko.

━━ INTERPRETATION
• Höherer Treynor = besser risikoadjustierte Performance.
• Vergleich nur bei gleicher Benchmark und gleichem rf sinnvoll.
• Negatives Beta macht die Treynor Ratio schwer interpretierbar.`,

  'econ-71': `Information Ratio — misst die Konsistenz der benchmarkrelativen Outperformance.

━━ KONZEPT
Die Information Ratio setzt die aktive Rendite (Portfoliorendite minus Benchmark) ins Verhältnis zum Tracking Error. Sie ist das zentrale Maß für aktive Fondsmanager.

━━ FORMEL
$$IR = \\frac{\\bar{R}_P - \\bar{R}_B}{\\sigma(R_P - R_B)} = \\frac{\\alpha}{TE}$$

━━ PARAMETER
• **Portfolio-Renditen**: Renditereihe des Portfolios.
• **Benchmark-Renditen**: Renditereihe des Benchmark-Index.

━━ PARAMETEREMPFEHLUNG
• Benchmark muss zur Anlagestrategie passen (z.B. MSCI World für globale Aktien).
• Mind. 36 Monatsrenditen für stabile Schätzung.

━━ INTERPRETATION
• IR > 0.5: Gute aktive Performance.
• IR > 1.0: Exzellent (nur wenige Manager erreichen das dauerhaft).
• IR < 0: Portfolio underperformt den Benchmark konsistent.`,

  // ══════════════════════════════════════════════════════════
  // RISIKOMANAGEMENT
  // ══════════════════════════════════════════════════════════

  'econ-72': `Value at Risk (VaR) — maximaler erwarteter Verlust bei gegebenem Konfidenzniveau.

━━ KONZEPT
VaR beantwortet die Frage: "Wie viel kann ich maximal verlieren, mit einer Wahrscheinlichkeit von 95% (oder 99%), über einen bestimmten Zeithorizont?"

━━ FORMEL
$$\\text{Parametric VaR} = \\mu - z_\\alpha \\cdot \\sigma$$
$$\\text{VaR}_{\\alpha}(X): \\quad P(X \\leq -\\text{VaR}) = 1 - \\alpha$$

━━ PARAMETER
• **Renditevariable**: Renditereihe des Portfolios oder Assets.
• **Konfidenzniveau**: 90%, 95% oder 99%. Höher = konservativer.
• **Methode**: Historisch (aus empirischen Quantilen), Parametrisch (Normalverteilungsannahme), Monte Carlo (Simulation).
• **Horizont (Tage)**: Skalierung via $\\sqrt{T}$-Regel.

━━ PARAMETEREMPFEHLUNG
• **95%** ist der Industriestandard für internes Risikomanagement.
• **99%** wird von Basel III für regulatorisches Kapital gefordert.
• **Historisch**: Robust, aber erfordert genug Daten (≥ 250 Tage für täglichen VaR).
• **Parametrisch**: Schnell, aber unterschätzt Fat Tails.
• **Monte Carlo**: Flexibel, aber rechenintensiv.

━━ INTERPRETATION
• VaR = 2.5%: An 5% der Tage (95%-VaR) wird der Verlust 2.5% überschreiten.
• VaR ist kein Worst-Case — er sagt nichts über die Höhe der Verluste jenseits des VaR.
• Für Tail-Risk: Verwende CVaR (Expected Shortfall) als Ergänzung.`,

  'econ-73': `Conditional VaR (CVaR / Expected Shortfall) — durchschnittlicher Verlust jenseits des VaR.

━━ KONZEPT
CVaR beantwortet: "Wenn der VaR überschritten wird, wie hoch ist der durchschnittliche Verlust?" Es ist ein kohärentes Risikomaß (subadditiv) und wird von Basel III zunehmend bevorzugt.

━━ FORMEL
$$\\text{CVaR}_\\alpha = E[X \\mid X \\leq -\\text{VaR}_\\alpha] = \\frac{1}{1-\\alpha} \\int_0^{1-\\alpha} \\text{VaR}_u \\, du$$

━━ PARAMETER
• **Renditevariable**: Renditereihe.
• **Konfidenzniveau**: 90%, 95% oder 99%.

━━ PARAMETEREMPFEHLUNG
• Gleiche Wahl wie VaR. CVaR gibt immer den "schlimmeren" Wert an.

━━ INTERPRETATION
• CVaR ≥ VaR (immer). Differenz zeigt die Schwere der Tail-Verluste.
• CVaR = VaR bei Normalverteilung (Tail ist dünn). Großer Unterschied → Fat Tails.`,

  'econ-74': `Sharpe Ratio — Überschussrendite pro Einheit Gesamtrisiko.

━━ KONZEPT
William Sharpe (1966) definierte dieses Maß als universellen Performancevergleich. Es ist das meistverwendete risikoadjustierte Performancemaß.

━━ FORMEL
$$SR = \\frac{\\bar{R}_P - R_f}{\\sigma_P}$$

━━ PARAMETER
• **Renditevariable**: Renditereihe des Portfolios.
• **rf**: Risikofreier Zins.

━━ PARAMETEREMPFEHLUNG
• **rf**: Kurzfristiger Staatsanleihenzins, gleiche Frequenz wie Renditen.
• Annualisierung: $SR_{ann} = SR_{period} \\cdot \\sqrt{\\text{Perioden pro Jahr}}$
• Bei täglichen Daten: $\\times \\sqrt{252}$, bei monatlichen: $\\times \\sqrt{12}$.

━━ INTERPRETATION
• SR > 1: Ausgezeichnet.
• SR 0.5–1: Gut.
• SR < 0: Portfolio underperformt den risikofreien Zins.
• Vergleich nur bei gleicher Frequenz und gleichem rf sinnvoll.`,

  'econ-75': `Sortino Ratio — wie Sharpe, aber bestraft nur Downside-Volatilität.

━━ KONZEPT
Die Sortino Ratio (1981) ersetzt die Gesamtvolatilität durch die Downside-Deviation — nur Renditen unterhalb des MAR (Minimum Acceptable Return) werden als Risiko gezählt.

━━ FORMEL
$$\\text{Sortino} = \\frac{\\bar{R}_P - MAR}{\\sigma_{\\text{down}}}$$
$$\\sigma_{\\text{down}} = \\sqrt{\\frac{1}{n} \\sum_{R_i < MAR} (R_i - MAR)^2}$$

━━ PARAMETER
• **Renditevariable**: Renditereihe.
• **MAR (Mindestrendite)**: Minimum Acceptable Return. Häufig 0 oder rf.

━━ PARAMETEREMPFEHLUNG
• **MAR = 0**: Bestraft nur negative Renditen.
• **MAR = rf**: Bestraft Underperformance vs. risikofreien Zins.
• Besonders sinnvoll bei schiefverteilten Renditen (z.B. Hedgefonds, Optionsstrategien).

━━ INTERPRETATION
• Sortino > Sharpe: Asymmetrisch positive Renditen (gut).
• Sortino < Sharpe: Das Risiko liegt überwiegend auf der Downside-Seite.`,

  'econ-76': `Maximum Drawdown — größter Rückgang vom Hoch zum Tief.

━━ KONZEPT
Der Maximum Drawdown misst die schlimmste Peak-to-Trough-Verlustphase in einer Zeitreihe. Er ist für Investoren oft intuitiver als Volatilität.

━━ FORMEL
$$MDD = \\max_{t \\in [0,T]} \\frac{P_{\\text{peak}} - P_t}{P_{\\text{peak}}}$$

━━ PARAMETER
• **Preis-/Renditevariable**: Preis- oder kumulative Renditereihe.

━━ INTERPRETATION
• MDD = 50%: Portfolio hat seinen Wert einmal halbiert.
• Erholung von 50% Drawdown erfordert 100% Gewinn!
• Typische MDD für Aktienportfolios: 20–60% (Finanzkrise 2008: ~55%).`,

  'econ-77': `Beta-Schätzung — Maß für das systematische Risiko eines Assets.

━━ KONZEPT
Beta misst die Sensitivität einer Anlage gegenüber Marktbewegungen. Es ist die Steigung der Regressionsgeraden von Asset- auf Marktrenditen.

━━ FORMEL
$$\\beta = \\frac{\\text{Cov}(R_i, R_m)}{\\text{Var}(R_m)}$$

━━ PARAMETER
• **Asset-Renditen**: Renditereihe des Assets.
• **Markt-Renditen**: Renditereihe des Marktindex.

━━ PARAMETEREMPFEHLUNG
• Mind. 36 Monatsbeobachtungen für stabiles Beta.
• Bloomberg-Standard: 60 Monate, monatlich.
• Barra-Modell: 2 Jahre, wöchentlich.

━━ INTERPRETATION
• β = 1: Gleiche Bewegung wie der Markt.
• β > 1: Aggressiv (z.B. Tech-Aktien, oft β ≈ 1.2–1.5).
• β < 1: Defensiv (z.B. Versorger, Consumer Staples, β ≈ 0.5–0.8).
• β < 0: Negativer Markt-Zusammenhang (selten, z.B. Gold, inverse ETFs).`,

  'econ-78': `Tracking Error — Standardabweichung der aktiven Rendite.

━━ KONZEPT
Der Tracking Error misst, wie stark ein Portfolio von seiner Benchmark abweicht. Geringe TE → Index-nahe Strategie; hohe TE → aktiv abweichend.

━━ FORMEL
$$TE = \\sigma(R_P - R_B) = \\sqrt{\\frac{1}{n-1} \\sum_t (R_{P,t} - R_{B,t} - \\overline{\\Delta R})^2}$$

━━ PARAMETER
• **Portfolio-Renditen**: Renditereihe des Portfolios.
• **Benchmark-Renditen**: Renditereihe der Benchmark.

━━ INTERPRETATION
• TE < 1% annualisiert: Passive/Index-Strategie.
• TE 1–3%: Enhanced Index.
• TE 3–10%: Aktiv gemanagt.
• TE > 10%: Hochaktiv oder alternative Strategie.`,

  'econ-79': `Calmar Ratio — Rendite im Verhältnis zum Maximum Drawdown.

━━ KONZEPT
Der Calmar Ratio kombiniert Rendite und Drawdown-Risiko. Er gibt an, wie viel annualisierte Rendite pro Einheit des schlimmsten Rückgangs erzielt wird.

━━ FORMEL
$$\\text{Calmar} = \\frac{\\text{CAGR}}{|\\text{MaxDD}|}$$

━━ PARAMETER
• **Renditevariable**: Renditereihe des Portfolios.

━━ PARAMETEREMPFEHLUNG
• Mind. 3 Jahre Daten für aussagekräftigen Calmar Ratio.
• Vergleich nur über gleiche Zeiträume sinnvoll.

━━ INTERPRETATION
• Calmar > 1: Jährliche Rendite übersteigt den schlimmsten Rückgang.
• Calmar > 3: Exzellent.
• Calmar < 0.5: Rendite rechtfertigt das Drawdown-Risiko kaum.`,

  // ══════════════════════════════════════════════════════════
  // ANLEIHEN & ZINSSTRUKTUR
  // ══════════════════════════════════════════════════════════

  'econ-80': `Anleihebewertung — Barwert aller zukünftigen Couponzahlungen und des Nennwerts.

━━ KONZEPT
Der faire Preis einer Anleihe ist der Barwert (Present Value) aller Cashflows, diskontiert mit der Rendite (YTM).

━━ FORMEL
$$P = \\sum_{t=1}^{T} \\frac{C}{(1+y/m)^t} + \\frac{F}{(1+y/m)^T}$$
wobei C = Kupon, F = Nennwert, y = YTM, m = Kuponfrequenz.

━━ PARAMETER
• **Nennwert**: Face Value der Anleihe (typisch 1.000).
• **Kuponsatz**: Jährliche Kuponrate als Dezimalzahl.
• **YTM**: Yield to Maturity als Dezimalzahl.
• **Laufzeit**: Restlaufzeit in Jahren.
• **Kupon-Frequenz**: 1 (jährlich), 2 (halbjährlich), 4 (vierteljährlich).

━━ INTERPRETATION
• P > F: Anleihe handelt mit Aufschlag (Premium) → Kuponsatz > YTM.
• P < F: Anleihe handelt mit Abschlag (Discount) → Kuponsatz < YTM.
• P = F: At Par → Kuponsatz = YTM.`,

  'econ-81': `Yield to Maturity (YTM) — die Effektivverzinsung einer Anleihe.

━━ KONZEPT
YTM ist der Diskontierungssatz, der den aktuellen Marktpreis exakt mit dem Barwert aller zukünftigen Cashflows gleichsetzt. Es wird iterativ gelöst (Newton-Raphson).

━━ FORMEL
$$P = \\sum_{t=1}^{T} \\frac{C}{(1+y/m)^t} + \\frac{F}{(1+y/m)^T} \\quad \\Rightarrow \\text{löse nach } y$$

━━ PARAMETER
• **Marktpreis**: Aktueller Kurs der Anleihe.
• **Nennwert, Kuponsatz, Laufzeit, Frequenz**: Wie bei Bewertung.

━━ INTERPRETATION
• YTM ist die "All-in"-Rendite bei Halten bis Laufzeitende.
• Annahme: Alle Kupons werden zum YTM reinvestiert (oft unrealistisch).`,

  'econ-82': `Duration (Macaulay & Modified) — Preissensitivität gegenüber Zinsänderungen.

━━ KONZEPT
Macaulay-Duration: Gewichteter Durchschnitt der Zahlungszeitpunkte.
Modified Duration: Prozentuale Preisänderung pro 1%-Punkt Renditeänderung.

━━ FORMEL
$$D_{Mac} = \\frac{\\sum_{t=1}^{T} t \\cdot \\frac{CF_t}{(1+y)^t}}{P}$$
$$D_{Mod} = \\frac{D_{Mac}}{1 + y/m}$$
$$\\%\\Delta P \\approx -D_{Mod} \\cdot \\Delta y$$

━━ INTERPRETATION
• Hohe Duration → hohe Zinssensitivität.
• Nullkupon-Anleihen: Duration = Laufzeit.
• Kuponanleihen: Duration < Laufzeit (je höher der Kupon, desto kürzer die Duration).`,

  'econ-83': `Konvexität — Krümmung der Preis-Rendite-Kurve (2. Ordnung).

━━ KONZEPT
Duration ist eine lineare Approximation. Konvexität korrigiert den Fehler bei großen Zinsänderungen.

━━ FORMEL
$$\\%\\Delta P \\approx -D_{Mod} \\cdot \\Delta y + \\frac{1}{2} \\cdot C \\cdot (\\Delta y)^2$$

━━ INTERPRETATION
• Positive Konvexität: Anleihe gewinnt bei Zinsrückgang mehr als sie bei Zinsanstieg verliert.
• Höhere Konvexität ist für den Anleger vorteilhaft.`,

  'econ-84': `Nelson-Siegel-Kurve — parametrisches Modell der Zinsstrukturkurve.

━━ FORMEL
$$y(\\tau) = \\beta_0 + \\beta_1 \\frac{1-e^{-\\tau/\\lambda}}{\\tau/\\lambda} + \\beta_2 \\left(\\frac{1-e^{-\\tau/\\lambda}}{\\tau/\\lambda} - e^{-\\tau/\\lambda}\\right)$$

━━ PARAMETER
• **β₀**: Langfristniveau (Level).
• **β₁**: Kurzfristkomponente (Slope). Negativ → normal steigend.
• **β₂**: Mittelfristkomponente (Curvature). Bestimmt den Hump.
• **λ**: Abklingrate. Steuert, wo der Hump liegt.

━━ PARAMETEREMPFEHLUNG
• β₀ ≈ 3–5% für typische Zinskurven.
• β₁ ≈ −1 bis −3% für normale Steilheit.
• λ ≈ 1–3 für den Peak bei 2–5 Jahren.`,

  'econ-85': `Svensson-Kurve — erweitertes Nelson-Siegel mit zweitem Hump-Term.

━━ FORMEL
$$y(\\tau) = \\beta_0 + \\beta_1 \\frac{1-e^{-\\tau/\\lambda_1}}{\\tau/\\lambda_1} + \\beta_2 \\left(\\frac{1-e^{-\\tau/\\lambda_1}}{\\tau/\\lambda_1} - e^{-\\tau/\\lambda_1}\\right) + \\beta_3 \\left(\\frac{1-e^{-\\tau/\\lambda_2}}{\\tau/\\lambda_2} - e^{-\\tau/\\lambda_2}\\right)$$

━━ INTERPRETATION
• Flexibler als Nelson-Siegel für komplexe Kurvenformen.
• Deutsche Bundesbank und EZB verwenden Svensson für offizielle Zinsstrukturkurven.`,

  'econ-86': `Forward-Rate-Kurve — implizierte zukünftige Zinssätze aus der Spot-Kurve.

━━ FORMEL
$$f(t_1, t_2) = \\frac{(1+y_{t_2})^{t_2}}{(1+y_{t_1})^{t_1}}^{1/(t_2-t_1)} - 1$$

━━ INTERPRETATION
• Forward Rates reflektieren Markterwartungen für zukünftige Zinsen.
• Steigende Forward-Kurve: Markt erwartet Zinserhöhungen.`,

  // ══════════════════════════════════════════════════════════
  // DERIVATE & OPTIONEN
  // ══════════════════════════════════════════════════════════

  'econ-87': `Black-Scholes — geschlossene Formel für europäische Optionspreise.

━━ KONZEPT
Black & Scholes (1973) und Merton leiteten die Bewertungsformel für europäische Call- und Put-Optionen auf Basis einer risikoneutralen Bewertung her.

━━ FORMEL
$$C = S \\cdot N(d_1) - K e^{-rT} N(d_2)$$
$$P = K e^{-rT} N(-d_2) - S \\cdot N(-d_1)$$
$$d_1 = \\frac{\\ln(S/K) + (r + \\sigma^2/2)T}{\\sigma\\sqrt{T}}, \\quad d_2 = d_1 - \\sigma\\sqrt{T}$$

━━ PARAMETER
• **S**: Aktueller Kurs des Basiswerts.
• **K**: Ausübungspreis (Strike).
• **T**: Restlaufzeit in Jahren.
• **r**: Risikofreier Zins (stetig).
• **σ**: Volatilität des Basiswerts (annualisiert).
• **Typ**: Call oder Put.

━━ PARAMETEREMPFEHLUNG
• **σ**: Historische Volatilität der letzten 30–90 Tage, oder implizite Volatilität aus dem Markt.
• **r**: Stetig verzinster risikofreier Zins. $r_{stetig} = \\ln(1 + r_{diskret})$
• **T**: Handelstage / 252 für tägliche Optionen.

━━ INTERPRETATION
• Option-Preis steigt mit σ, T und |S−K| (intrinsischer Wert).
• ATM-Optionen (S ≈ K) sind am sensitivsten gegenüber Volatilität.`,

  'econ-88': `Greeks — Sensitivitätskennzahlen von Optionen.

━━ KONZEPT
Die Greeks messen, wie sich der Optionspreis bei Änderung der Inputparameter bewegt.

━━ FORMEL
$$\\Delta = \\frac{\\partial C}{\\partial S}, \\quad \\Gamma = \\frac{\\partial^2 C}{\\partial S^2}, \\quad \\Theta = \\frac{\\partial C}{\\partial T}$$
$$\\nu = \\frac{\\partial C}{\\partial \\sigma}, \\quad \\rho = \\frac{\\partial C}{\\partial r}$$

━━ INTERPRETATION
• **Δ (Delta)**: Preisänderung pro 1€ Bewegung im Basiswert. Call: 0–1, Put: −1–0.
• **Γ (Gamma)**: Änderungsrate von Delta. Hoch bei ATM-Optionen nahe Verfall.
• **Θ (Theta)**: Täglicher Zeitwertverfall. Meist negativ für Long-Positionen.
• **ν (Vega)**: Preisänderung pro 1%-Punkt Volatilitätsänderung.
• **ρ (Rho)**: Preisänderung pro 1%-Punkt Zinsänderung.`,

  'econ-89': `Put-Call-Parität — Gleichgewichtsbeziehung zwischen Call, Put, Aktie und Bond.

━━ FORMEL
$$C - P = S - K \\cdot e^{-rT}$$

━━ INTERPRETATION
• Verletzung der Parität → Arbitrage-Gelegenheit.
• Löse nach dem fehlenden Wert auf, um den fairen Preis zu bestimmen.`,

  'econ-90': `Binomialbaum (CRR) — schrittweise Optionsbewertung mit Auf/Ab-Bewegungen.

━━ KONZEPT
Cox, Ross & Rubinstein (1979) diskretisieren die Aktienkursbewegung in einen Baum mit Auf- und Ab-Schritten.

━━ FORMEL
$$u = e^{\\sigma\\sqrt{\\Delta t}}, \\quad d = 1/u, \\quad p = \\frac{e^{r\\Delta t} - d}{u - d}$$

━━ PARAMETER
• **N Schritte**: Mehr Schritte = genauere Konvergenz zu Black-Scholes.
• **Stil**: European (Ausübung nur am Verfall) oder American (jederzeit).

━━ PARAMETEREMPFEHLUNG
• N ≥ 50 für gute Konvergenz. N = 200 für hohe Präzision.
• American-Stil für Puts und dividendenzahlende Aktien besonders relevant.`,

  'econ-91': `Implizite Volatilität — rückgerechnete σ aus dem Marktpreis.

━━ KONZEPT
IV ist die Volatilität, die in die Black-Scholes-Formel eingesetzt werden muss, um den beobachteten Optionspreis zu reproduzieren. Sie wird via Newton-Raphson iteriert.

━━ INTERPRETATION
• IV > historische Vol: Markt erwartet höhere zukünftige Schwankungen.
• IV-Surface (Strike × Maturity): Zeigt den "Volatility Smile/Skew".`,

  'econ-92': `Monte-Carlo-Simulation — Optionsbewertung durch stochastische Pfadsimulation.

━━ FORMEL
$$S_T = S_0 \\cdot \\exp\\left[(r - \\sigma^2/2)T + \\sigma\\sqrt{T}\\cdot Z\\right], \\quad Z \\sim N(0,1)$$
$$C \\approx e^{-rT} \\cdot \\frac{1}{N} \\sum_{i=1}^{N} \\max(S_T^{(i)} - K, 0)$$

━━ PARAMETEREMPFEHLUNG
• N ≥ 10.000 für akzeptable Genauigkeit.
• N = 100.000+ für Konfidenzintervalle < 1%.
• Besonders nützlich für pfadabhängige/exotische Optionen.`,

  // ══════════════════════════════════════════════════════════
  // ZINSRECHNUNG & BEWERTUNG
  // ══════════════════════════════════════════════════════════

  'econ-93': `Barwert / Endwert — grundlegende Zeitwertberechnung des Geldes.

━━ FORMEL
$$FV = PV \\cdot (1+r)^n \\quad \\text{(diskret)}$$
$$FV = PV \\cdot e^{r \\cdot n} \\quad \\text{(stetig)}$$

━━ PARAMETEREMPFEHLUNG
• Diskrete Verzinsung für die meisten Finanzprodukte.
• Stetige Verzinsung für theoretische Modelle (Black-Scholes, Zinsstruktur).`,

  'econ-94': `Annuität / Perpetuity — Barwert regelmäßiger Zahlungen.

━━ FORMEL
$$PV_{\\text{Annuität}} = PMT \\cdot \\frac{1-(1+r)^{-n}}{r}$$
$$PV_{\\text{Perpetuity}} = \\frac{PMT}{r}$$
$$PV_{\\text{Growing Perp.}} = \\frac{PMT}{r-g}$$

━━ PARAMETEREMPFEHLUNG
• Wachstumsrate g muss kleiner als r sein (sonst Divergenz).
• Für Immobilienbewertung: Miete als PMT, Kapitalisierungsrate als r.`,

  'econ-95': `NPV (Net Present Value) — Kapitalwertmethode für Investitionsentscheidungen.

━━ FORMEL
$$NPV = -CF_0 + \\sum_{t=1}^{T} \\frac{CF_t}{(1+r)^t}$$

━━ PARAMETEREMPFEHLUNG
• **Diskontrate**: WACC für Unternehmensebene, projektspezifischer Zinssatz für Einzelprojekte.
• NPV > 0 → Projekt wertschöpfend, NPV < 0 → wertvernichtend.`,

  'econ-96': `IRR (Internal Rate of Return) — der Zinssatz, der den NPV auf Null setzt.

━━ FORMEL
$$0 = -CF_0 + \\sum_{t=1}^{T} \\frac{CF_t}{(1+IRR)^t}$$

━━ PARAMETEREMPFEHLUNG
• Vergleiche IRR mit den Kapitalkosten (WACC): IRR > WACC → Projekt akzeptieren.
• Vorsicht: Mehrere IRRs möglich bei wechselnden Vorzeichen der Cashflows.`,

  'econ-97': `DCF (Discounted Cash Flow) — Unternehmensbewertung via Free-Cashflow-Prognose.

━━ FORMEL
$$V = \\sum_{t=1}^{T} \\frac{FCF_t}{(1+WACC)^t} + \\frac{FCF_{T+1}/(WACC-g)}{(1+WACC)^T}$$

━━ PARAMETEREMPFEHLUNG
• **FCF-Wachstum**: Branchenüblich 3–8% für die Projektionsphase.
• **Terminalwachstum**: Max. langfristiges BIP-Wachstum (2–3%).
• **WACC**: Berechne separat über das WACC-Tool.
• Der Terminal Value macht oft 60–80% des Unternehmenswertes aus.`,

  'econ-98': `WACC (Weighted Average Cost of Capital) — gewichtete Kapitalkosten.

━━ FORMEL
$$WACC = \\frac{E}{E+D} \\cdot R_E + \\frac{D}{E+D} \\cdot R_D \\cdot (1-T_c)$$

━━ PARAMETER
• **E, D**: Marktwert Eigenkapital und Fremdkapital.
• **R_E**: Eigenkapitalkosten (z.B. via CAPM geschätzt).
• **R_D**: Fremdkapitalkosten (Zinssatz auf Schulden).
• **T_c**: Körperschaftsteuersatz.

━━ PARAMETEREMPFEHLUNG
• **R_E via CAPM**: $R_E = R_f + \\beta \\cdot (R_m - R_f)$. Typisch: 8–12%.
• **R_D**: Effektiver Zinssatz auf ausstehende Schulden.
• **T_c**: Landesüblicher Steuersatz (Deutschland ~30%, USA ~21%).
• Verwende Marktwerte statt Buchwerte für E und D.`,

};

/** Get help text for an economics tool by its ID */
export function getEconHelpText(toolId: string): string | null {
  return ECON_HELP[toolId] ?? null;
}
