/* ============================================================
   DEUTSCHE ÜBERSETZUNG — ANALYSE-HILFEINHALTE
   ============================================================
   Spiegelt die Struktur von analysisHelpContent.ts wider.
   Jeder Eintrag enthält:
     — Was das Konzept ist und wie es berechnet wird
     — Datenanforderungen und Voraussetzungen
     — Wie man es in dieser App verwendet
     — Wie man Ergebnisse interpretiert
   ============================================================ */

export const ANALYSIS_HELP_DE: Record<string, string> = {

  // ══════════════════════════════════════════════════════════
  // METHODEN-LEITFÄDEN — Vollständige Analysemethoden-Erklärungen
  // ══════════════════════════════════════════════════════════

  descriptivesGuide: `Deskriptive Statistiken fassen zentrale Tendenz, Streuung und Form eines Datensatzes zusammen, ohne Rückschlüsse auf die Grundgesamtheit zu ziehen.

━━ WAS SIE ERHALTEN
Mittelwert, Standardabweichung, Min, Max, Schiefe, Kurtosis, Perzentile und visuelle Zusammenfassungen (Histogramm, Boxplot) für jede ausgewählte Variable.

━━ DATENANFORDERUNGEN
• Skalenniveau: Metrisch (Intervall- oder Verhältnisskala). Kategoriale Daten führen zu irreführenden Ergebnissen.
• Stichprobengröße: Jedes N ≥ 1 funktioniert, aber N ≥ 30 liefert stabilere Schätzungen.
• Keine Verteilungsannahmen erforderlich — deskriptive Statistiken sind immer gültig.

━━ ANWENDUNG IN DIESER APP
1. Wählen Sie „Descriptives" unter Analysieren → Deskriptive Statistiken.
2. Verschieben Sie eine oder mehrere numerische Variablen in die Auswahlliste.
3. Klicken Sie auf ▶ Ausführen. Ergebnisse erscheinen im Ausgabe-Viewer.
Tipp: Wählen Sie mehrere Renditereihen zum Vergleich nebeneinander aus.

━━ ERGEBNISSE INTERPRETIEREN
• Mittelwert vs. Median: Weichen sie deutlich voneinander ab, ist die Verteilung schief.
• Große Std.-Abw. relativ zum Mittelwert zeigt hohe Variabilität an.
• Schiefe ≠ 0 deutet auf Asymmetrie hin (häufig bei Finanzrenditen).
• Exzess-Kurtosis > 0 bedeutet schwere Ränder (mehr Extremwerte als bei einer Normalverteilung).

━━ PORTFOLIO-KONTEXT
Verwenden Sie deskriptive Statistiken als ersten Schritt für jede Portfolioanalyse. Prüfen Sie, ob Renditen symmetrisch sind, wie volatil einzelne Assets sind und ob Ausreißer vorhanden sind, bevor Sie fortgeschrittenere Tests durchführen.

━━ RECHENBEISPIEL
Angenommen, Sie haben 5 tägliche Renditen für AAPL (in %): 0,8; −1,2; 0,5; 2,1; −0,4.

1. Mittelwert: $\\bar{x} = \\frac{0{,}8 + (-1{,}2) + 0{,}5 + 2{,}1 + (-0{,}4)}{5} = \\frac{1{,}8}{5} = 0{,}36\\%$
2. Abweichungen vom Mittelwert: 0,44; −1,56; 0,14; 1,74; −0,76
3. Quadrierte Abweichungen: 0,194; 2,434; 0,020; 3,028; 0,578
4. Varianz: $s^2 = \\frac{6{,}254}{4} = 1{,}564$
5. Std.-Abw.: $s = \\sqrt{1{,}564} \\approx 1{,}25\\%$
6. Median: Sortiert → −1,2; −0,4; 0,5; 0,8; 2,1 → Median = 0,5%

Interpretation: Mittelwert (0,36%) > 0 deutet auf einen leichten positiven Trend hin. Std.-Abw. (1,25%) zeigt moderate tägliche Volatilität. Mittelwert (0,36) < Median (0,5) → leichte Linksschiefe, typisch für Finanzrenditen mit gelegentlichen starken Einbrüchen.

━━ VERWENDETE VARIABLEN
• $x_i$ — Einzelne Datenwerte (tägliche Renditen in %)
• $n$ — Anzahl der Beobachtungen (hier: 5)
• $\\bar{x}$ — Stichprobenmittelwert (arithmetisches Mittel)
• $s^2$ — Stichprobenvarianz (mittlere quadratische Abweichung, mit $n-1$)
• $s$ — Stichproben-Standardabweichung ($\\sqrt{s^2}$)
• Median — Mittlerer Wert bei sortierter Reihenfolge

━━ KERNAUSSAGEN
• Deskriptive Statistiken erfordern keine Verteilungsannahmen — immer als erster Schritt gültig.
• Divergenz von Mittelwert und Median zeigt Schiefe; große Std.-Abw. relativ zum Mittelwert signalisiert hohes Risiko.
• Exzess-Kurtosis > 0 bedeutet schwere Ränder — Extremereignisse sind wahrscheinlicher als bei einer Normalverteilung.
• Betrachten Sie immer Histogramm und Boxplot visuell, bevor Sie Hypothesentests durchführen.
• Finanzrenditen sind typischerweise linksschief und leptokurtisch — gehen Sie nicht von Normalverteilung aus, ohne dies zu prüfen.`,

  frequenciesGuide: `Häufigkeiten erstellen Häufigkeitstabellen, die zeigen, wie oft jeder Wert (oder Wertebereich) vorkommt, zusammen mit zusammenfassenden Statistiken und Histogrammen.

━━ WANN VERWENDEN
Verwenden Sie Häufigkeiten, wenn Sie die Verteilung einer Variable verstehen müssen — wie Werte verteilt sind, welche Werte am häufigsten vorkommen und ob es ungewöhnliche Muster gibt.

━━ DATENANFORDERUNGEN
• Funktioniert sowohl mit metrischen als auch kategorialen Daten.
• Bei metrischen Daten werden Werte automatisch in Klassen eingeteilt.
• Jede Stichprobengröße funktioniert, aber sehr kleines N erzeugt spärliche Tabellen.

━━ ANWENDUNG IN DIESER APP
1. Wählen Sie „Frequencies" unter Analysieren → Deskriptive Statistiken.
2. Verschieben Sie eine oder mehrere Variablen in die Auswahlliste.
3. Klicken Sie auf ▶ Ausführen.
Die Tabelle zeigt Häufigkeit, Prozent, Gültige Prozent und Kumulierte Prozent für jeden Wert/jede Klasse.

━━ ERGEBNISSE INTERPRETIEREN
• Häufigkeit: Absolute Anzahl, wie oft ein Wert vorkommt.
• Prozent: Anteil aller Beobachtungen (einschließlich fehlender Werte).
• Gültige Prozent: Anteil der nicht-fehlenden Beobachtungen.
• Kumulierte %: Laufende Summe — nützlich zur visuellen Identifizierung von Medianen und Perzentilen.
• Das Histogramm visualisiert die Verteilungsform.

━━ PORTFOLIO-KONTEXT
Verwenden Sie Häufigkeiten, um zu prüfen, ob Renditen um bestimmte Werte gruppieren, Renditeregime zu identifizieren oder ob eine Gruppierungsvariable ausgewogene Gruppengrößen hat, bevor Sie Gruppenvergleiche durchführen.`,

  exploreGuide: `Explore bietet eine eingehende Untersuchung von Verteilungen, einschließlich deskriptiver Statistiken, Konfidenzintervallen, Normalitätstests, Extremwerten, Boxplots und Histogrammen.

━━ WANN VERWENDEN
Verwenden Sie Explore als gründliche Vorab-Analyse vor dem Einsatz parametrischer Tests. Es beantwortet: „Ist meine Variable normalverteilt? Gibt es Ausreißer? Welche Konfidenzintervalle gelten?"

━━ DATENANFORDERUNGEN
• Metrische Daten (Intervall- oder Verhältnisskala).
• N ≥ 5 für Normalitätstests (manche Tests erfordern N ≥ 20).
• Funktioniert mit einer einzelnen Variable oder mehreren Variablen.

━━ ANWENDUNG IN DIESER APP
1. Wählen Sie „Explore" unter Analysieren → Deskriptive Statistiken.
2. Verschieben Sie eine oder mehrere Variablen in die Auswahlliste.
3. Klicken Sie auf ▶ Ausführen.
Ergebnisse umfassen Normalitätstests (K-S, Jarque-Bera, D'Agostino), Konfidenzintervalle, Extremwerte und visuelle Darstellungen.

━━ ERGEBNISSE INTERPRETIEREN
• K-S / J-B / D'Agostino: p < 0,05 → Normalitätsannahme wird verworfen.
• Konfidenzintervall: 95% wahrscheinlich, dass der wahre Mittelwert in diesem Bereich liegt.
• Extremwerte: Zeigt die 5 niedrigsten/höchsten Werte — prüfen Sie auf Datenfehler.
• Boxplot: Visualisiert Median, Quartile und Ausreißer.

━━ PORTFOLIO-KONTEXT
Prüfen Sie vor Regressionen oder Korrelationsanalysen immer, ob Renditen normalverteilt sind. Finanzrenditen weichen häufig von der Normalverteilung ab (schwere Ränder, Schiefe) — Explore hilft, das richtige Analyseverfahren auszuwählen.`,

  correlationGuide: `Bivariate Korrelation misst die Stärke und Richtung der linearen (oder monotonen) Beziehung zwischen Variablenpaaren.

━━ WAS SIE ERHALTEN
Eine Korrelationsmatrix, die den Korrelationskoeffizienten, p-Wert und N (paarweise) für jedes Variablenpaar zeigt. Dazu eine Heatmap für visuelle Interpretation.

━━ DATENANFORDERUNGEN
• Mindestens 2 Variablen erforderlich.
• Pearson: Beide Variablen sollten metrisch und annähernd normalverteilt sein mit linearer Beziehung.
• Spearman/Kendall: Funktioniert auch mit ordinalen Daten und nicht-linearen (aber monotonen) Beziehungen.
• N ≥ 10 empfohlen, N ≥ 30 liefert zuverlässigere p-Werte.

━━ ANWENDUNG IN DIESER APP
1. Wählen Sie „Bivariate" unter Analysieren → Korrelation.
2. Verschieben Sie 2+ Variablen in die Auswahlliste.
3. Wählen Sie die Methode: Pearson (Standard), Spearman oder Kendall.
4. Klicken Sie auf ▶ Ausführen.

━━ ERGEBNISSE INTERPRETIEREN
• r/ρ nahe +1: Starke positive Beziehung (beide steigen zusammen).
• r/ρ nahe −1: Starke negative Beziehung (eine steigt, andere fällt).
• r/ρ nahe 0: Keine lineare/monotone Beziehung.
• |r| < 0,3 = schwach, 0,3–0,7 = moderat, > 0,7 = stark.
• p < 0,05: Die Korrelation ist statistisch signifikant.

━━ PORTFOLIO-KONTEXT
Korrelationen sind das Fundament der Modernen Portfoliotheorie (Markowitz). Niedrig korrelierte Assets bieten Diversifikationsvorteile. Verwenden Sie die Korrelationsmatrix als Eingabe für die Mean-Variance-Optimierung.

━━ RECHENBEISPIEL
Pearson-Korrelation zwischen AAPL-Renditen (X) und MSFT-Renditen (Y), jeweils 5 Beobachtungen:

$$r = \\frac{\\sum (x_i - \\bar{x})(y_i - \\bar{y})}{\\sqrt{\\sum (x_i - \\bar{x})^2 \\cdot \\sum (y_i - \\bar{y})^2}}$$

Interpretation: r = 0,85 bedeutet starke positive Korrelation — AAPL und MSFT bewegen sich stark in die gleiche Richtung. Diversifikation zwischen beiden ist begrenzt.

━━ VERWENDETE VARIABLEN
• $r$ — Pearson-Korrelationskoeffizient
• $\\rho$ — Spearman-Rangkorrelation
• $\\tau$ — Kendall-Tau-Rangkorrelation
• $n$ — Paarweise gültige Beobachtungen
• $p$ — p-Wert (Signifikanz)

━━ KERNAUSSAGEN
• Korrelation ≠ Kausalität — zwei korrelierte Variablen könnten von einem dritten Faktor beeinflusst werden.
• Pearson misst nur lineare Beziehungen. Für nicht-lineare, verwenden Sie Spearman.
• Korrelationen können sich über die Zeit ändern (Regimewechsel). Prüfen Sie die Stabilität über verschiedene Zeiträume.`,

  partialCorrGuide: `Partielle Korrelation misst die Beziehung zwischen zwei Variablen, nachdem der Einfluss einer oder mehrerer Kontrollvariablen entfernt wurde.

━━ WANN VERWENDEN
Wenn Sie vermuten, dass eine Korrelation zwischen X und Y durch eine dritte Variable Z verzerrt (konfundiert) wird. Die partielle Korrelation zeigt, wie viel der Beziehung bestehen bleibt, nachdem Z kontrolliert wurde.

━━ DATENANFORDERUNGEN
• Mindestens 3 Variablen: 2 Testvariablen + mindestens 1 Kontrollvariable.
• Alle Variablen sollten metrisch sein.
• N sollte deutlich größer sein als die Anzahl der Kontrollvariablen.

━━ ANWENDUNG IN DIESER APP
1. Wählen Sie „Partial" unter Analysieren → Korrelation.
2. Verschieben Sie 3+ Variablen in die Auswahlliste.
3. Die letzte Variable wird als Kontrollvariable behandelt.
4. Klicken Sie auf ▶ Ausführen.

━━ ERGEBNISSE INTERPRETIEREN
• Partielle r ≈ Nullter-Ordnung-r: Die Kontrollvariable hat wenig Einfluss.
• Partielle r < Nullter-Ordnung-r: Ein Teil der ursprünglichen Korrelation war konfundiert.
• Partielle r ≈ 0: Die ursprüngliche Beziehung war vollständig durch die Kontrollvariable bedingt (Scheinkorrelation).

━━ PORTFOLIO-KONTEXT
Beispiel: AAPL und MSFT korrelieren mit r = 0,85. Ist dies eine direkte Beziehung, oder treiben Marktbewegungen (S&P 500) beide? Partielle Korrelation mit S&P 500 als Kontrollvariable zeigt die „echte" Beziehung nach Entfernung des Markteffekts.`,

  regressionGuide: `Lineare Regression (OLS) modelliert die Beziehung zwischen einer abhängigen Variable (Y) und einer oder mehreren unabhängigen Variablen ($X_1, X_2, \\ldots$) als lineare Gleichung.

━━ WAS SIE ERHALTEN
Modellzusammenfassung ($R^2$, Adj. $R^2$, Standardfehler, Durbin-Watson), ANOVA-Tabelle ($F$-Test für Gesamtmodell), Koeffiziententabelle ($B$, $\\beta$, $t$, $p$, KI) und Residualdiagramm.

━━ DATENANFORDERUNGEN
• Y (abhängig): Metrisch, stetig.
• X (unabhängig): Metrisch. Kategoriale Prädiktoren erfordern Dummy-Codierung.
• N ≥ 15 pro Prädiktor (Faustregel).
• Lineare Beziehung zwischen X und Y.

━━ VORAUSSETZUNGEN
1. Linearität: Beziehung ist linear (prüfen mit Streudiagramm).
2. Homoskedastizität: Residual-Varianz ist konstant (prüfen mit Residualdiagramm).
3. Normalverteilung der Residuen: Residuen sind normalverteilt (wichtig für Inferenz).
4. Unabhängigkeit der Residuen: Keine Autokorrelation (Durbin-Watson ≈ 2).
5. Keine Multikollinearität: Prädiktoren sind nicht stark korreliert.

━━ ANWENDUNG IN DIESER APP
1. Wählen Sie „Linear" unter Analysieren → Regression.
2. Verschieben Sie Variablen: Erste = Y (abhängig), Rest = X (unabhängig).
3. Klicken Sie auf ▶ Ausführen.

━━ ERGEBNISSE INTERPRETIEREN
• $R^2$: Anteil der Varianz in Y, der durch das Modell erklärt wird.
• $F$-Test (p < 0,05): Das Gesamtmodell ist signifikant.
• Koeffizient $B$: Vorhergesagte Änderung in Y pro Einheitserhöhung in X.
• $t$-Test (p < 0,05): Dieser Prädiktor trägt signifikant zum Modell bei.
• Residualdiagramm: Zufällige Streuung = Voraussetzungen erfüllt.

━━ PORTFOLIO-KONTEXT
CAPM-Regression: $R_i - R_f = \\alpha + \\beta(R_m - R_f) + \\epsilon$.
• $\\beta$ = Beta des Assets (Marktrisiko-Sensitivität).
• $\\alpha$ = Jensens Alpha (Überrendite nach Risikobereinigung).
• $R^2$ = Anteil der durch den Markt erklärten Renditevariation.

━━ RECHENBEISPIEL
AAPL monatliche Überschussrendite (Y) regrediert auf S&P 500 Überschussrendite (X):
$\\hat{Y} = 0{,}3 + 1{,}2X$

Interpretation: AAPL hat ein Beta von 1,2 (20% volatiler als der Markt) und ein Alpha von 0,3% pro Monat (positive Überrendite).

━━ KERNAUSSAGEN
• Prüfen Sie immer die Voraussetzungen (Residualdiagramm, Durbin-Watson, VIF für Multikollinearität).
• $R^2$ allein genügt nicht — ein hohes $R^2$ kann durch Überanpassung entstehen.
• Verwenden Sie Adj. $R^2$ zum Vergleich von Modellen mit unterschiedlicher Prädiktoranzahl.
• Bei Zeitreihen: Durbin-Watson < 1,5 deutet auf Autokorrelation hin — erwägen Sie verzögerte Variablen.`,

  oneSampleTGuide: `Der Einstichproben-T-Test prüft, ob der Mittelwert einer einzelnen Variable signifikant von einem hypothetischen Wert ($\\mu_0$) abweicht.

━━ WANN VERWENDEN
Wenn Sie testen möchten, ob ein Stichprobenmittelwert von einem bekannten oder theoretischen Wert abweicht (z.B. „Ist die durchschnittliche Rendite ≠ 0?").

━━ HYPOTHESEN
$H_0: \\mu = \\mu_0$ (Mittelwert gleich dem Testwert)
$H_1: \\mu \\neq \\mu_0$ (Mittelwert unterschiedlich, zweiseitig)

━━ FORMEL
$$t = \\frac{\\bar{x} - \\mu_0}{s / \\sqrt{n}}, \\quad df = n - 1$$

━━ DATENANFORDERUNGEN
• Metrische, stetige Variable.
• Beobachtungen unabhängig voneinander.
• Annähernde Normalverteilung (weniger wichtig bei N ≥ 30 dank ZGS).

━━ ANWENDUNG IN DIESER APP
1. Wählen Sie „One-Sample T" unter Analysieren → T-Tests.
2. Verschieben Sie eine oder mehrere Variablen in die Auswahlliste.
3. Geben Sie den Testwert ($\\mu_0$) ein.
4. Klicken Sie auf ▶ Ausführen.

━━ ERGEBNISSE INTERPRETIEREN
• p < 0,05: Der Mittelwert unterscheidet sich signifikant vom Testwert.
• Konfidenzintervall: Wenn es $\\mu_0$ nicht enthält → signifikant.
• Cohen's d: Effektgröße — wie groß ist der Unterschied praktisch?
• d ≈ 0,2 klein, d ≈ 0,5 mittel, d ≈ 0,8 groß.

━━ PORTFOLIO-KONTEXT
Testen Sie, ob die durchschnittliche Rendite einer Strategie signifikant von null abweicht: $H_0: \\mu_R = 0$. Ein signifikantes Ergebnis deutet darauf hin, dass die Strategie echte Überrenditen erzeugt (aber nicht zwingend nach Kosten).`,

  independentTGuide: `Der T-Test für unabhängige Stichproben vergleicht die Mittelwerte zweier unabhängiger Gruppen, um festzustellen, ob sie sich signifikant unterscheiden.

━━ WANN VERWENDEN
Wenn Sie zwei getrennte Gruppen vergleichen möchten (z.B. Renditen von Tech- vs. Healthcare-Aktien, Vor- vs. Nachkrise-Zeiträume).

━━ HYPOTHESEN
$H_0: \\mu_1 = \\mu_2$ (gleiche Mittelwerte)
$H_1: \\mu_1 \\neq \\mu_2$ (unterschiedliche Mittelwerte, zweiseitig)

━━ DATENANFORDERUNGEN
• 1. Variable: Metrisch (Testvariable).
• 2. Variable: Gruppierung mit genau 2 Gruppen.
• Unabhängige Beobachtungen innerhalb und zwischen Gruppen.
• Annähernde Normalverteilung innerhalb jeder Gruppe (weniger kritisch bei N ≥ 30).

━━ ANWENDUNG IN DIESER APP
1. Wählen Sie „Independent T" unter Analysieren → T-Tests.
2. 1. Variable = Testvariable (z.B. Rendite).
3. 2. Variable = Gruppierung (z.B. Sektor-Dummy 0/1).
4. Klicken Sie auf ▶ Ausführen.

━━ ERGEBNISSE INTERPRETIEREN
• Levene-Test zuerst prüfen:
  - p ≥ 0,05 → Varianzen gleich → obere Zeile (Student's t) ablesen.
  - p < 0,05 → Varianzen ungleich → untere Zeile (Welch's t) ablesen.
• p < 0,05: Die Gruppen unterscheiden sich signifikant im Mittelwert.
• Cohen's d: Praktische Bedeutsamkeit des Unterschieds.

━━ PORTFOLIO-KONTEXT
Vergleichen Sie Renditen zwischen Marktphasen (Bullen vs. Bärenmarkt), Sektoren oder Anlagestrategien. Cohen's d hilft einzuschätzen, ob der Unterschied die Transaktionskosten eines Strategiewechsels rechtfertigt.`,

  pairedTGuide: `Der T-Test für verbundene Stichproben vergleicht Mittelwerte aus derselben Gruppe zu zwei verschiedenen Zeitpunkten oder unter zwei verschiedenen Bedingungen.

━━ WANN VERWENDEN
Wenn die Messungen gepaart sind: gleiche Aktien vor/nach einem Ereignis, gleiche Fonds unter zwei Strategien, gleiche Unternehmen in zwei Quartalen.

━━ HYPOTHESEN
$H_0: \\mu_D = 0$ (kein Unterschied zwischen den Paaren)
$H_1: \\mu_D \\neq 0$ (systematischer Unterschied, zweiseitig)

━━ FORMEL
$$t = \\frac{\\bar{D}}{s_D / \\sqrt{n}}, \\quad df = n - 1$$
wobei $D_i = X_{1i} - X_{2i}$ die Differenzen der Paare sind.

━━ DATENANFORDERUNGEN
• Genau 2 verbundene (gepaarte) metrische Variablen.
• Die Differenzen sollten annähernd normalverteilt sein.
• In dieser App: Variablen werden paarweise zugeordnet (1.+2., 3.+4., ...).

━━ ANWENDUNG IN DIESER APP
1. Wählen Sie „Paired T" unter Analysieren → T-Tests.
2. Verschieben Sie die gepaarten Variablen (gerade Anzahl).
3. Klicken Sie auf ▶ Ausführen.

━━ ERGEBNISSE INTERPRETIEREN
• p < 0,05: Es gibt einen signifikanten systematischen Unterschied zwischen den Paaren.
• Mittlere Differenz: Die durchschnittliche Veränderung zwischen den Bedingungen.
• KI der Differenz: Enthält es null → nicht signifikant.

━━ PORTFOLIO-KONTEXT
Testen Sie, ob eine Portfolioumschichtung die Rendite signifikant verändert hat (gleiche Aktien, vor vs. nach Umschichtung). Oder ob Renditen sich zwischen zwei Quartalen signifikant unterscheiden.`,

  anovaGuide: `Die einfaktorielle Varianzanalyse (ANOVA) testet, ob sich die Mittelwerte von drei oder mehr unabhängigen Gruppen signifikant unterscheiden. Sie erweitert den unabhängigen T-Test auf mehrere Gruppen.

━━ WANN VERWENDEN
• 3+ Gruppen vergleichen (z.B. Renditen über verschiedene Sektoren, Quartale oder Ratingklassen).
• Eine metrische abhängige Variable, eine kategoriale Gruppierungsvariable mit 3+ Stufen.

━━ HYPOTHESEN
$H_0: \\mu_1 = \\mu_2 = \\ldots = \\mu_k$ (alle Gruppenmittelwerte gleich)
$H_1$: Mindestens ein Gruppenmittelwert unterscheidet sich.

━━ FORMEL
$$F = \\frac{MS_{\\text{zwischen}}}{MS_{\\text{innerhalb}}} = \\frac{SS_{\\text{zwischen}} / (k-1)}{SS_{\\text{innerhalb}} / (N-k)}$$

━━ VORAUSSETZUNGEN
1. Unabhängigkeit der Beobachtungen.
2. Normalverteilung innerhalb jeder Gruppe (weniger kritisch bei N ≥ 30 pro Gruppe).
3. Varianzhomogenität (Levene-Test, p ≥ 0,05). Bei Verletzung: Welch-ANOVA verwenden.

━━ ANWENDUNG IN DIESER APP
1. Wählen Sie „One-Way ANOVA" unter Analysieren → Mittelwertvergleiche.
2. 1. Variable = Abhängige (z.B. Rendite).
3. 2. Variable = Faktor/Gruppierung (z.B. Sektor mit 3+ Ausprägungen).
4. Klicken Sie auf ▶ Ausführen.

━━ ERGEBNISSE INTERPRETIEREN
• $F$-Test (p < 0,05): Es gibt signifikante Unterschiede zwischen den Gruppen.
• $\\eta^2$ / $\\omega^2$: Effektgröße — wie viel Varianz erklärt der Faktor?
• Bonferroni Post-hoc: Welche spezifischen Gruppenpaare unterscheiden sich?
• ANOVA sagt nur, DASS sich mindestens eine Gruppe unterscheidet — nicht WELCHE.

━━ PORTFOLIO-KONTEXT
Vergleichen Sie Renditen über Sektoren, Marktphasen oder Ratingklassen. Die Effektgröße ($\\eta^2$) zeigt, wie viel der Renditevarianz durch die Gruppenzugehörigkeit erklärt wird.`,

  mannWhitneyGuide: `Der Mann-Whitney-U-Test ist die nichtparametrische Alternative zum unabhängigen T-Test. Er testet, ob zwei unabhängige Gruppen aus der gleichen Verteilung stammen.

━━ WANN VERWENDEN
• Wenn die Daten nicht normalverteilt sind.
• Wenn die Daten ordinal skaliert sind (Ränge statt exakter Werte).
• Als robuste Alternative zum T-Test bei Ausreißern oder schiefen Verteilungen.

━━ HYPOTHESEN
$H_0$: Die Verteilungen beider Gruppen sind identisch.
$H_1$: Die Verteilungen unterscheiden sich (in Lage und/oder Form).

━━ WIE ES FUNKTIONIERT
1. Alle Werte beider Gruppen werden gemischt und in Ränge umgewandelt.
2. Die Rangsummen werden pro Gruppe berechnet.
3. U-Statistik und z-Test bestimmen, ob die Rangverteilung systematisch verschoben ist.

━━ DATENANFORDERUNGEN
• 2 unabhängige Gruppen.
• Mind. ordinale Daten.
• Keine Normalverteilungsannahme.

━━ ANWENDUNG IN DIESER APP
1. Wählen Sie „Mann-Whitney U" unter Analysieren → Nichtparametrische Tests.
2. 1. Variable = Testvariable.
3. 2. Variable = Gruppierung (2 Gruppen).
4. Klicken Sie auf ▶ Ausführen.

━━ ERGEBNISSE INTERPRETIEREN
• p < 0,05: Die Gruppen unterscheiden sich signifikant.
• Rang-Biserial r: Effektgröße (|r| < 0,3 = klein, 0,3–0,5 = mittel, > 0,5 = groß).
• Mittlere Ränge: Die Gruppe mit dem höheren mittleren Rang hat tendenziell höhere Werte.

━━ PORTFOLIO-KONTEXT
Verwenden Sie den Mann-Whitney-Test, wenn Finanzrenditen stark von der Normalverteilung abweichen (häufig bei kleinen Stichproben oder Krisenzeiträumen).`,

  kruskalWallisGuide: `Der Kruskal-Wallis-H-Test ist die nichtparametrische Alternative zur einfaktoriellen ANOVA. Er testet, ob drei oder mehr unabhängige Gruppen aus der gleichen Verteilung stammen, basierend auf Rängen.

━━ WANN VERWENDEN
• 3+ Gruppen vergleichen, wenn ANOVA-Voraussetzungen verletzt sind.
• Ordinale Daten oder stark schiefe/nicht-normale Verteilungen.
• Als robuste Alternative zur ANOVA.

━━ HYPOTHESEN
$H_0$: Alle Gruppen stammen aus der gleichen Verteilung.
$H_1$: Mindestens eine Gruppe unterscheidet sich.

━━ FORMEL
$$H = \\frac{12}{N(N+1)} \\sum_{i=1}^k \\frac{R_i^2}{n_i} - 3(N+1)$$

━━ DATENANFORDERUNGEN
• 3+ unabhängige Gruppen.
• Mind. ordinale Daten.
• Keine Normalverteilungsannahme.

━━ ANWENDUNG IN DIESER APP
1. Wählen Sie „Kruskal-Wallis" unter Analysieren → Nichtparametrische Tests.
2. 1. Variable = Abhängige.
3. 2. Variable = Faktor (3+ Gruppen).
4. Klicken Sie auf ▶ Ausführen.

━━ ERGEBNISSE INTERPRETIEREN
• p < 0,05: Mindestens eine Gruppe unterscheidet sich signifikant.
• $\\eta_H^2$: Effektgröße (basierend auf H-Statistik).
• Dunn-Post-hoc: Welche spezifischen Gruppenpaare unterscheiden sich?

━━ PORTFOLIO-KONTEXT
Vergleichen Sie Renditen über mehrere Sektoren oder Ratingklassen, wenn die Verteilungen stark von der Normalverteilung abweichen.`,

  crosstabsGuide: `Kreuztabellen (Kontingenzanalyse) analysieren die Beziehung zwischen zwei kategorialen Variablen mittels Kontingenztafeln und Chi-Quadrat-Tests.

━━ WANN VERWENDEN
• Beziehung zwischen zwei kategorialen Variablen untersuchen.
• Testen, ob zwei Klassifikationen unabhängig voneinander sind.
• Muster in Häufigkeitsverteilungen erkennen.

━━ HYPOTHESEN
$H_0$: Die Variablen sind unabhängig (keine Assoziation).
$H_1$: Die Variablen sind assoziiert.

━━ DATENANFORDERUNGEN
• 2 kategoriale (nominale oder ordinale) Variablen.
• Erwartete Häufigkeit ≥ 5 in mindestens 80% der Zellen.
• N sollte ausreichend groß sein (Faustregel: N ≥ 5 × Zeilen × Spalten).

━━ ANWENDUNG IN DIESER APP
1. Wählen Sie „Crosstabs" unter Analysieren → Deskriptive Statistiken.
2. Verschieben Sie 2 Variablen in die Auswahlliste.
3. Klicken Sie auf ▶ Ausführen.

━━ ERGEBNISSE INTERPRETIEREN
• $\\chi^2$-Test (p < 0,05): Die Variablen sind signifikant assoziiert.
• Cramér's V: Effektgröße (0,1 = klein, 0,3 = mittel, 0,5 = groß).
• Adj. Residuen (|Wert| > 1,96): Diese Zelle weicht signifikant von der Erwartung ab.

━━ PORTFOLIO-KONTEXT
Untersuchen Sie, ob Marktrichtung (auf/ab) mit Sektor-Performance zusammenhängt. Oder ob bestimmte Ratingklassen in bestimmten Sektoren überrepräsentiert sind.`,

  welchTGuide: `Welch's T-Test ist eine robuste Variante des unabhängigen T-Tests, die KEINE gleichen Varianzen zwischen Gruppen voraussetzt. Er ist der empfohlene Standard für zweiseitige Mittelwertvergleiche.

━━ WANN VERWENDEN
• Immer als sichere Wahl bei zwei Gruppenvergleichen.
• Besonders wenn Levene-Test signifikant ist (p < 0,05).
• Kein Nachteil gegenüber dem klassischen T-Test bei gleichen Varianzen.

━━ VORTEILE
• Kontrolliert den Typ-I-Fehler besser als der klassische T-Test bei ungleichen Varianzen.
• Kaum Leistungsverlust bei tatsächlich gleichen Varianzen.
• Viele Statistiker empfehlen ihn als Standard-Methode.

━━ PORTFOLIO-KONTEXT
Verwenden Sie Welch's T immer, wenn Sie zwei Anlagegruppen vergleichen und nicht sicher sind, ob die Volatilitäten gleich sind (was in der Praxis selten der Fall ist).`,

  welchAnovaGuide: `Welch's ANOVA ist eine robuste Version der einfaktoriellen ANOVA, die keine gleichen Varianzen (Homoskedastizität) zwischen Gruppen voraussetzt.

━━ WANN VERWENDEN
• Wenn der Levene-Test signifikant ist (ungleiche Varianzen).
• Als sicherere Alternative zur klassischen ANOVA.
• Bei ungleichen Gruppengrößen.

━━ VORTEILE
• Robuster als die klassische ANOVA bei Varianzheterogenität.
• Kontrolliert den Typ-I-Fehler besser bei ungleichen Gruppengrößen.

━━ PORTFOLIO-KONTEXT
Beim Vergleich von Renditen über Sektoren oder Strategien sind die Volatilitäten (Varianzen) fast nie gleich. Welch's ANOVA ist dann die zuverlässigere Wahl.`,

  pcaGuide: `Hauptkomponentenanalyse (PCA) reduziert die Dimensionalität eines Datensatzes, indem neue orthogonale Variablen (Hauptkomponenten) gefunden werden, die die meiste Varianz erfassen.

━━ WANN VERWENDEN
• Viele korrelierte Variablen auf wenige Dimensionen reduzieren.
• Latente Strukturen in den Daten identifizieren.
• Vor Regressionen/Clustering Multikollinearität reduzieren.

━━ DATENANFORDERUNGEN
• Mindestens 3 metrische Variablen.
• Variablen sollten korreliert sein (sonst ist PCA nutzlos).
• N sollte deutlich größer sein als die Anzahl der Variablen.

━━ ERGEBNISSE INTERPRETIEREN
• Eigenwerte: Wie viel Varianz jede Komponente erklärt.
• Erklärte Varianz (%): Kumuliert — wie viele Komponenten nötig, um 80%+ zu erklären.
• Ladungen: Welche Variablen jede Komponente am stärksten beeinflussen.
• Screeplot: Eigenwerte grafisch — Knick zeigt die optimale Komponentenanzahl.

━━ PORTFOLIO-KONTEXT
PCA auf Renditen zeigt die latenten Risikofaktoren. Die erste Komponente ist oft „der Markt", die zweite „Sektor/Stil". Nützlich für Faktormodelle und Risikobudgetierung.`,

  factorAnalysisGuide: `Faktorenanalyse identifiziert latente (verborgene) Faktoren, die die Korrelationen zwischen beobachteten Variablen erklären. Anders als PCA modelliert sie explizit gemeinsame vs. einzigartige Varianz.

━━ UNTERSCHIED ZU PCA
• PCA: Datenreduktion — alle Varianz einbeziehen.
• Faktorenanalyse: Latente Faktoren schätzen — nur gemeinsame Varianz modellieren.
• Faktorenanalyse ist eher modellbasiert und interpretierbarer.

━━ PORTFOLIO-KONTEXT
Identifizieren Sie, welche latenten Faktoren (z.B. Markt, Größe, Value) die Korrelationsstruktur Ihrer Assets erklären. Grundlage für Multi-Faktor-Modelle wie Fama-French.`,

  multivariateOverviewGuide: `Multivariate Analyse untersucht Beziehungen zwischen drei oder mehr Variablen gleichzeitig. Sie geht über bivariate Methoden hinaus, die nur 2 Variablen gleichzeitig betrachten.

━━ VERFÜGBARE METHODEN
• PCA: Dimensionsreduktion.
• Faktorenanalyse: Latente Faktoren identifizieren.
• Multiple Regression: Y durch mehrere X vorhersagen.
• Partielle Korrelation: Beziehung kontrolliert für Drittvariablen.

━━ PORTFOLIO-KONTEXT
Portfolioanalyse ist von Natur aus multivariat — Sie betrachten Renditen, Risiko, Korrelationen und Faktor-Expositionen gleichzeitig. Multivariate Methoden sind essentiell für Portfoliooptimierung.`,

  assumptionCheckGuide: `Bevor ein statistischer Test durchgeführt wird, müssen seine Voraussetzungen geprüft werden. Werden Voraussetzungen verletzt, kann der Test irreführende Ergebnisse liefern.

━━ WICHTIGSTE VORAUSSETZUNGEN
1. Normalverteilung: K-S, Jarque-Bera, D'Agostino-Tests (p ≥ 0,05 → normal).
2. Varianzhomogenität: Levene-Test (p ≥ 0,05 → gleiche Varianzen).
3. Unabhängigkeit: Beobachtungen dürfen nicht abhängig sein (Durbin-Watson ≈ 2).
4. Skalenniveau: T-Tests/ANOVA benötigen metrische Daten.

━━ WAS TUN BEI VERLETZUNG?
• Normalverteilung verletzt → Nichtparametrische Tests (Mann-Whitney, Kruskal-Wallis).
• Varianzen ungleich → Welch-Tests verwenden.
• Autokorrelation → Verzögerte Variablen oder robuste Standardfehler.
• Ordinalskala → Rangbasierte Tests (Spearman, Kruskal-Wallis).

━━ PORTFOLIO-KONTEXT
Finanzrenditen verletzen häufig die Normalverteilungsannahme (schwere Ränder, Schiefe). Prüfen Sie immer die Voraussetzungen und wählen Sie ggf. robuste/nichtparametrische Alternativen.`,

  // ══════════════════════════════════════════════════════════
  // APP-FUNKTIONS-LEITFÄDEN
  // ══════════════════════════════════════════════════════════

  variableSelectorGuide: `Der Variablen-Selektor ermöglicht die Auswahl von Spalten aus verschiedenen Datensätzen zur Analyse. Variablen aus mehreren Datensätzen können kombiniert werden.

━━ ANSICHTSMODI
• Ordner-Ansicht: Navigieren Sie durch Datenquelle → Datensatz → Variablen.
• Gruppiert: Variablen nach Datensatz, Sektor oder Quelle gruppiert.
• Flache Liste: Alle Variablen alphabetisch sortiert.

━━ STAPELAUSWAHL
• „Alle Passenden auswählen": Wählt alle zur Suche passenden Variablen.
• „+N"-Badge: Gleichnamige Variable aus allen Datensätzen auswählen.
• Ctrl+Klick: Mehrere Variablen markieren, dann mit ▶ verschieben.

━━ FILTER
Filtern Sie nach Datenquelle, Sektor, Branche oder Skalenniveau, um die richtige Variable schnell zu finden.`,

  crossDatasetMergeGuide: `Wenn Variablen aus verschiedenen Datensätzen analysiert werden, müssen diese per Datumsabgleich zusammengeführt werden. Die Merge-Strategie bestimmt, wie Datumslücken behandelt werden.

━━ STRATEGIEN
• Inner: Nur gemeinsame Daten behalten (strengste, keine fehlenden Werte).
• Forward Fill: Letztbekannten Wert fortschreiben (häufig bei Finanzmarktdaten).
• Linear: Fehlende Werte linear interpolieren.
• Mean Fill: Fehlende Werte mit Spaltenmittelwert ersetzen.
• Drop: Zeilen mit fehlenden Werten entfernen.`,

  datasetOverviewGuide: `Die Datensatz-Schnellübersicht zeigt eine zusammenklappbare Zusammenfassung aller geladenen Datensätze, einschließlich der Anzahl der Variablen, Datumsbereiche und Datenfrequenz.

━━ VERWENDUNG
Klicken Sie auf einen Datensatz, um ihn als primären Datensatz im Daten-Editor auszuwählen. Der primäre Datensatz bestimmt die Datenansicht und die automatisch vorausgewählten Variablen.`,

  // ══════════════════════════════════════════════════════════
  // DESKRIPTIVE STATISTIKEN — Einzelkennzahlen
  // ══════════════════════════════════════════════════════════

  count: `Anzahl der gültigen (nicht-fehlenden) Beobachtungen in der Stichprobe.

━━ INTERPRETATION
Prüfen Sie, ob der Stichprobenumfang für die geplante Analyse ausreicht. T-Tests benötigen typischerweise N ≥ 10, Korrelationen N ≥ 30 für stabile Schätzungen. Wenn sich N stark zwischen Variablen unterscheidet, sind die Daten unausgewogen.`,

  missing: `Anzahl der fehlenden oder ungültigen Werte in der Variable.

━━ INTERPRETATION
Viele fehlende Werte (> 10%) können Analysen verzerren. Ursachen prüfen: zufällig fehlend (MCAR), systematisch fehlend (MNAR), oder datumsbezogen (z.B. keine Wochenend-Handelsdaten). Hoher Anteil fehlender Werte senkt die statistische Power und kann Stichproben-Bias einführen.`,

  mean: `Arithmetisches Mittel — die Summe aller Werte geteilt durch die Anzahl.

━━ FORMEL
$$\\bar{x} = \\frac{1}{n} \\sum_{i=1}^{n} x_i$$

━━ INTERPRETATION
Das am häufigsten verwendete Lagemaß. Empfindlich gegenüber Ausreißern — ein einzelner Extremwert kann den Mittelwert stark verschieben. Für schiefe Verteilungen (typisch für Finanzrenditen) den Median als robustere Alternative betrachten.`,

  median: `Median — der mittlere Wert, wenn die Daten sortiert sind. 50% der Werte liegen darüber, 50% darunter.

━━ INTERPRETATION
Robust gegenüber Ausreißern, daher oft besser als der Mittelwert für schiefe Verteilungen geeignet. In der Finanzanalyse: Wenn Median < Mittelwert, gibt es positive Extremwerte (Rechtsschiefe). Wenn Median > Mittelwert, gibt es negative Extremwerte (Linksschiefe — häufig bei Aktienrenditen).`,

  mode: `Modus — der am häufigsten auftretende Wert. Bei stetigen Daten möglicherweise nicht eindeutig.`,

  std: `Standardabweichung — misst die durchschnittliche Entfernung der Werte vom Mittelwert.

━━ FORMEL
$$s = \\sqrt{\\frac{1}{n-1} \\sum_{i=1}^{n} (x_i - \\bar{x})^2}$$

━━ INTERPRETATION
Standardabweichung in denselben Einheiten wie die Originaldaten. Bei Finanzrenditen wird sie als Volatilität bezeichnet — das wichtigste Risikomaß im Portfolio-Management. Annualisierung: $\\sigma_{\\text{jährl.}} = \\sigma_{\\text{tägl.}} \\times \\sqrt{252}$.`,

  variance: `Varianz — das Mittel der quadrierten Abweichungen vom Mittelwert. Varianz = $s^2$.

━━ FORMEL
$$s^2 = \\frac{1}{n-1} \\sum_{i=1}^{n} (x_i - \\bar{x})^2$$

━━ INTERPRETATION
Die Varianz ist die Standardabweichung zum Quadrat. Da sie in quadrierten Einheiten vorliegt, ist sie schwerer zu interpretieren als die Standardabweichung. In der Portfoliotheorie ist die Portfolio-Varianz eine gewichtete Summe von Kovarianzen.`,

  min: `Minimum — der kleinste beobachtete Wert in der Stichprobe.

━━ INTERPRETATION
Prüfen Sie, ob der Minimalwert plausibel ist (kein Datenfehler). In der Risikoanalyse zeigt das Minimum den schlimmsten beobachteten Fall.`,

  max: `Maximum — der größte beobachtete Wert in der Stichprobe.

━━ INTERPRETATION
Prüfen Sie, ob der Maximalwert plausibel ist. Extreme Maximalwerte können auf Datenfehler oder außergewöhnliche Ereignisse hinweisen.`,

  range: `Spannweite = Max − Min. Die Gesamtstreuung der Daten.

━━ FORMEL
$$R = x_{\\max} - x_{\\min}$$

━━ INTERPRETATION
Einfachstes Streuungsmaß. Sehr empfindlich gegenüber Ausreißern. Verwenden Sie IQR für ein robusteres Streuungsmaß.`,

  skewness: `Schiefe — misst die Asymmetrie der Verteilung.

━━ FORMEL
$$g_1 = \\frac{n}{(n-1)(n-2)} \\sum\\!\\left(\\frac{x_i - \\bar{x}}{s}\\right)^{\\!3}$$
(adjustierter Fisher-Pearson standardisierter Momentkoeffizient)

━━ INTERPRETATION
• Schiefe = 0: Symmetrische Verteilung (wie Normalverteilung).
• Schiefe > 0 (Rechtsschiefe): Langer rechter Rand — mehr positive Extremwerte.
• Schiefe < 0 (Linksschiefe): Langer linker Rand — mehr negative Extremwerte.

━━ PORTFOLIO-KONTEXT
Aktienrenditen sind typischerweise leicht linksschief — Crash-Risiko. Optionsstrategien haben oft positive Schiefe. Anleger bevorzugen im Allgemeinen positive Schiefe.`,

  kurtosis: `Kurtosis (Exzess) — misst die Schwere der Ränder relativ zur Normalverteilung.

━━ FORMEL
$$g_2 = \\frac{n(n+1)}{(n-1)(n-2)(n-3)} \\sum\\!\\left(\\frac{x_i - \\bar{x}}{s}\\right)^{\\!4} - \\frac{3(n-1)^2}{(n-2)(n-3)}$$
(Exzess-Kurtosis, stichprobenkorrigiert; Normalverteilung hat $g_2 = 0$)

━━ INTERPRETATION
• Exzess-Kurtosis = 0: Normalverteilung (mesokurtisch).
• > 0 (leptokurtisch): Schwere Ränder — mehr Extremwerte als erwartet. Typisch für Finanzrenditen.
• < 0 (platykurtisch): Leichte Ränder — weniger Extremwerte als erwartet.

Wichtig: Viele Programme berichten Exzess-Kurtosis (= Kurtosis − 3), sodass 0 die Normalverteilung darstellt.`,

  cv: `Variationskoeffizient: $CV = s \\, / \\, \\bar{x}$. Ein dimensionsloses Maß der relativen Variabilität.

━━ FORMEL
$$CV = \\frac{s}{\\bar{x}} \\times 100\\%$$

━━ INTERPRETATION
Ermöglicht den Vergleich der Streuung von Variablen mit unterschiedlichen Einheiten oder Mittelwerten. Höherer CV = höheres relatives Risiko.`,

  sem: `Standardfehler des Mittelwerts: $SEM = s \\, / \\, \\sqrt{n}$.

━━ FORMEL
$$SEM = \\frac{s}{\\sqrt{n}}$$

━━ INTERPRETATION
Misst die Präzision des Stichprobenmittelwerts als Schätzer des Populationsmittelwerts. Wird kleiner mit zunehmendem N.`,

  iqr: `Interquartilsabstand: $IQR = Q_3 - Q_1$. Die Spannweite der mittleren 50% der Daten.

━━ FORMEL
$$IQR = Q_3 - Q_1$$

━━ INTERPRETATION
Ein robustes Streuungsmaß — nicht von Ausreißern beeinflusst (anders als Spannweite oder SD). Wird zur Definition von Ausreißergrenzen verwendet: Werte unter $Q_1 - 1{,}5 \\times IQR$ oder über $Q_3 + 1{,}5 \\times IQR$ werden in Boxplots als Ausreißer markiert.`,

  q1: `25. Perzentil (erstes Quartil). 25% der Werte liegen unterhalb dieses Punktes.`,
  q3: `75. Perzentil (drittes Quartil). 75% der Werte liegen unterhalb dieses Punktes.`,
  p5: `5. Perzentil — nur 5% der Beobachtungen liegen unterhalb dieses Wertes. Approximiert den VaR(95%) in der Risikoanalyse.`,
  p10: `10. Perzentil — 10% der Beobachtungen liegen unterhalb dieses Wertes.`,
  p25: `25. Perzentil (Q1) — 25% der Beobachtungen liegen unterhalb dieses Wertes.`,
  p50: `50. Perzentil (Median) — teilt die Daten in zwei gleiche Hälften.`,
  p75: `75. Perzentil (Q3) — 75% der Beobachtungen liegen unterhalb dieses Wertes.`,
  p90: `90. Perzentil — 90% der Beobachtungen liegen unterhalb dieses Wertes.`,
  p95: `95. Perzentil — 95% der Beobachtungen liegen unterhalb dieses Wertes. Wichtig zur Identifikation extrem positiver Renditen.`,

  trimmedMean5: `5%-Getrimmter Mittelwert — der Mittelwert nach Entfernung der niedrigsten und höchsten 5% der Werte.

━━ FORMEL
$$\\bar{x}_{\\text{trim}} = \\frac{1}{n - 2k} \\sum_{i=k+1}^{n-k} x_{(i)}, \\quad k = \\lfloor 0.05 \\cdot n \\rfloor$$
wobei $x_{(i)}$ die geordneten Werte sind.

━━ INTERPRETATION
Robuster gegenüber Ausreißern als der reguläre Mittelwert. Wenn der getrimmte Mittelwert wesentlich vom Mittelwert abweicht, beeinflussen Ausreißer den Mittelwert. Nützlich für Finanzrenditen, bei denen Extremwerte häufig sind.`,

  meanCI: `95%-Konfidenzintervall für den Mittelwert.

━━ FORMEL
$$\\bar{x} \\pm t_{\\alpha/2,\\, n-1} \\cdot \\frac{s}{\\sqrt{n}}$$
wobei $t_{\\alpha/2,\\, n-1}$ der kritische Wert der $t$-Verteilung ist.

━━ INTERPRETATION
Wir sind zu 95% sicher, dass der wahre Populationsmittelwert innerhalb dieses Bereichs liegt. Ein schmaleres KI zeigt eine präzisere Schätzung an (bedingt durch größeres N oder kleinere SD). Wenn das KI für eine Renditevariable die Null enthält, ist die mittlere Rendite nicht signifikant von null verschieden.`,

  // ══════════════════════════════════════════════════════════
  // NORMALITÄTSTESTS
  // ══════════════════════════════════════════════════════════

  ks: `Kolmogorov-Smirnov-Test (Lilliefors-Korrektur) — vergleicht die empirische CDF mit einer Normal-CDF.

━━ FORMEL
$$D = \\sup_x |F_n(x) - F_0(x)|$$
wobei $F_n(x)$ = empirische CDF, $F_0(x)$ = theoretische Normal-CDF.

━━ INTERPRETATION
$p < 0{,}05$ → Nullhypothese der Normalität wird verworfen. Die Daten weichen signifikant von der Normalverteilung ab.
$p \\geq 0{,}05$ → Kein Beleg gegen Normalität (beweist nicht Normalität).

━━ EINSCHRÄNKUNGEN
Sehr sensitiv bei großem $N$ — fast jeder Datensatz mit $N > 200$ zeigt signifikante Nicht-Normalität. Bei großen Stichproben auf Schiefe/Kurtosis und visuelle Prüfungen (Histogramm, Q-Q-Plot) achten.`,

  jb: `Jarque-Bera-Test — basiert auf Schiefe und Kurtosis, unter Verwendung einer $\\chi^2$-Verteilung mit $df = 2$.

━━ FORMEL
$$JB = \\frac{n}{6}\\left(S^2 + \\frac{(K-3)^2}{4}\\right)$$
wobei $S$ = Schiefe, $K$ = Kurtosis; verglichen mit $\\chi^2(2)$.

━━ INTERPRETATION
$p < 0{,}05$ → Normalität wird verworfen. Die Daten haben signifikante Schiefe, Exzess-Kurtosis oder beides.
Dieser Test ist besonders sensitiv gegenüber schweren Rändern (häufig bei Finanzdaten).`,

  dagostino: `D'Agostino-Pearson Omnibus-Test — kombiniert Schiefe- und Kurtosis-$z$-Werte zu einem einzigen Test.

━━ FORMEL
$$K^2 = Z_1(g_1)^2 + Z_2(g_2)^2$$
wobei $Z_1, Z_2$ die $z$-Transformationen von Schiefe und Kurtosis sind; verglichen mit $\\chi^2(2)$.

━━ INTERPRETATION
$p < 0{,}05$ → Normalität wird verworfen. Stärker als K-S bei der Erkennung von Abweichungen von der Normalität durch Schiefe und Kurtosis. Erfordert $N \\geq 20$.`,

  // ══════════════════════════════════════════════════════════
  // KORRELATIONEN
  // ══════════════════════════════════════════════════════════

  pearson: `Pearsons r — misst die Stärke und Richtung der linearen Beziehung zwischen zwei Variablen.

━━ FORMEL
$$r = \\frac{\\sum (x_i - \\bar{x})(y_i - \\bar{y})}{\\sqrt{\\sum (x_i - \\bar{x})^2 \\cdot \\sum (y_i - \\bar{y})^2}}$$

━━ WERTEBEREICH
−1 (perfekt negative lineare Beziehung) bis +1 (perfekt positive lineare Beziehung). 0 = keine lineare Beziehung.

━━ VORAUSSETZUNGEN
• Beide Variablen: Intervall- oder Verhältnisskala, stetig.
• Beide sollten annähernd normalverteilt sein.
• Die Beziehung sollte linear sein (nicht gekrümmt).

━━ INTERPRETATION
|r| < 0,3 = schwach, 0,3–0,7 = moderat, > 0,7 = stark.

━━ PORTFOLIO-KONTEXT
Pearson-Korrelation ist das Fundament der Modernen Portfoliotheorie (Markowitz). Verwenden Sie sie für Korrelationsmatrizen in der Portfoliooptimierung. Wenn Renditen nicht normalverteilt sind, bevorzugen Sie Spearman.`,

  spearman: `Spearmans $\\rho$ (Rho) — eine rangbasierte Korrelation, die monotone Assoziationen misst.

━━ FORMEL
$$\\rho = 1 - \\frac{6 \\sum d_i^2}{n(n^2 - 1)}$$
wobei $d_i = \\text{Rang}(x_i) - \\text{Rang}(y_i)$ (Kurzformel ohne Bindungen; bei Bindungen wird Pearson auf Rängen berechnet).

━━ WERTEBEREICH
−1 bis +1 (gleiche Skala wie Pearson). Werte liegen meist nahe an Pearsons $r$, wenn die Beziehung linear ist.

━━ FUNKTIONSWEISE
Beide Variablen werden in Ränge umgewandelt, dann wird Pearsons r auf den Rängen berechnet. Dies erfasst jede monotone Beziehung (nicht nur lineare).

━━ VORTEILE GEGENÜBER PEARSON
• Funktioniert mit ordinalen Daten.
• Robust gegenüber Ausreißern (Extremwerte verzerren Ränge nicht).
• Erkennt nicht-lineare, aber monotone Beziehungen (z.B. logarithmische Kurven).

━━ METHODENVERGLEICH
| Kriterium          | Pearson $r$         | Spearman $\\rho$     | Kendall $\\tau$      |
|:------------------:|:-------------------:|:-------------------:|:-------------------:|
| Wertebereich       | −1 bis +1           | −1 bis +1           | −1 bis +1           |
| Typische Größe     | Am größten          | ≈ Pearson           | 15–30% kleiner      |
| Erkennt            | Nur linear          | Monoton             | Monoton             |
| Skalenniveau       | Intervall/Verhältnis| Ordinal+            | Ordinal+            |
| Ausreißer-robust   | Nein                | Ja                  | Ja                  |
| Am besten für      | Normalverteilte Daten| Nicht-normal / ordinal| Kleines N / viele Bindungen |

⚠ Ein Kendall $\\tau = 0{,}50$ ist NICHT gleichwertig mit einem Pearson $r = 0{,}50$. Kendall-Werte sind systematisch kleiner — eine starke Kendall-Korrelation kann 0,5–0,7 betragen, wo Pearson 0,7–0,9 zeigen würde.

━━ PORTFOLIO-KONTEXT
Verwenden Sie Spearman, wenn Renditen schwere Ränder haben oder wenn Sie sich dafür interessieren, ob sich Assets in die gleiche Richtung bewegen, unabhängig von der Größenordnung.`,

  kendall: `Kendalls $\\tau$ (Tau-b) — Rangkorrelation basierend auf konkordanten und diskordanten Paaren.

━━ WERTEBEREICH
−1 bis +1, aber Werte sind systematisch KLEINER als Pearson oder Spearman für die gleichen Daten.

Faustregel zur Umrechnung:
$$r \\approx \\sin\\!\\left(\\tfrac{\\pi}{2} \\cdot \\tau\\right)$$
Beispiele: $\\tau = 0{,}5 \\approx r = 0{,}71$, $\\tau = 0{,}7 \\approx r = 0{,}89$, $\\tau = 0{,}3 \\approx r = 0{,}45$.

━━ FUNKTIONSWEISE
Für jedes Paar von Beobachtungen wird geprüft, ob sie in der Reihenfolge übereinstimmen (konkordant) oder nicht (diskordant).
$$\\tau = \\frac{C - D}{\\binom{n}{2}}, \\quad \\text{korrigiert für Bindungen}$$
wobei $C$ = konkordante Paare, $D$ = diskordante Paare.

━━ KENDALL vs. PEARSON INTERPRETATION
| Kendall $\\tau$ | ≈ Pearson $r$ | Stärke       |
|:--------------:|:-------------:|:------------:|
| 0,0–0,2        | 0,0–0,3       | Schwach      |
| 0,2–0,5        | 0,3–0,7       | Mittel       |
| 0,5–0,7        | 0,7–0,9       | Stark        |
| 0,7–1,0        | 0,9–1,0       | Sehr stark   |

━━ VORTEILE
• Robuster als Spearman bei kleinen Stichproben.
• Bessere Behandlung vieler gebundener Werte.
• Hat eine klarere probabilistische Interpretation: $\\tau$ = (Wahrscheinlichkeit der Konkordanz) − (Wahrscheinlichkeit der Diskordanz).

━━ PORTFOLIO-KONTEXT
Verwenden Sie ihn für Vergleiche mit kleinen Stichproben oder stilisierte Analysen, bei denen die genaue Rangreihenfolge wichtig ist.`,

  pValue: `$p$-Wert — die Wahrscheinlichkeit, ein so extremes (oder extremeres) Ergebnis zu beobachten, wenn die Nullhypothese wahr ist.

━━ INTERPRETATION
• $p < 0{,}001$: Sehr starker Beleg gegen $H_0$ (hoch signifikant).
• $p < 0{,}01$: Starker Beleg (typischerweise mit ** markiert).
• $p < 0{,}05$: Moderater Beleg (typischerweise mit * markiert). Die Standardschwelle.
• $p \\geq 0{,}05$: Unzureichender Beleg, um $H_0$ zu verwerfen.

━━ HÄUFIGE MISSVERSTÄNDNISSE
• $p < 0{,}05$ bedeutet NICHT „95% Wahrscheinlichkeit, dass der Effekt real ist." Es bedeutet: „Wenn $H_0$ wahr wäre, bestünde eine < 5% Chance, so extreme Daten zu sehen."
• Ein nicht-signifikantes $p$ beweist NICHT die Nullhypothese — es kann bedeuten, dass die Stichprobe zu klein ist.
• Berichten Sie immer Effektgrößen neben $p$-Werten (z.B. Cohen's $d$, $R^2$).`,

  nPairwise: `N (paarweise) — die Anzahl gültiger gepaarter Beobachtungen, die in dieser spezifischen Korrelation verwendet wurden.

━━ DETAILS
Wenn verschiedene Variablenpaare unterschiedliche Mengen fehlender Daten haben, kann N über die Matrix variieren. Ein niedriges N für ein bestimmtes Paar bedeutet, dass die Korrelationsschätzung weniger zuverlässig ist.`,

  significance: `** = p < 0,01 (hoch signifikant), * = p < 0,05 (signifikant). Zweiseitige Tests.

━━ DETAILS
Sterne zeigen statistische Signifikanz an. ** bedeutet weniger als 1% Wahrscheinlichkeit, dass die Korrelation dem Zufall geschuldet ist. Kein Stern bedeutet p ≥ 0,05 (auf dem konventionellen Niveau nicht signifikant).`,

  corrHeatmap: `Korrelations-Heatmap — visuelle Zusammenfassung der Korrelationsmatrix.

━━ HEATMAP LESEN
• Blau = positive Korrelation (Variablen bewegen sich zusammen).
• Rot = negative Korrelation (Variablen bewegen sich gegensätzlich).
• Farbintensität = Korrelationsstärke. Dunkler = stärker.
• Diagonale ist immer 1,0 (jede Variable korreliert perfekt mit sich selbst).

━━ PORTFOLIO-KONTEXT
Eine Heatmap mit viel dunklem Blau bedeutet hohe positive Ko-Bewegung — geringer Diversifikationsnutzen. Suchen Sie nach Blau-Rot-Mischungen: Assets mit negativer oder niedriger Korrelation helfen, das Portfoliorisiko zu senken.`,

  // ══════════════════════════════════════════════════════════
  // REGRESSIONSKENNZAHLEN
  // ══════════════════════════════════════════════════════════

  r: `Multiples $R$ — die Korrelation zwischen beobachteten und vorhergesagten Werten der abhängigen Variable. Wertebereich: 0 bis 1.

━━ FORMEL
$$R = \\sqrt{R^2} = \\text{Corr}(Y, \\hat{Y})$$

$R = \\sqrt{R^2}$. Ein hohes $R$ bedeutet, dass die Modellvorhersagen den tatsächlichen Werten nahe kommen.`,

  rSquared: `$R^2$ (Bestimmtheitsmaß) — der Anteil der Varianz in Y, der durch das Modell erklärt wird.

━━ FORMEL
$$R^2 = 1 - \\frac{SS_{\\text{res}}}{SS_{\\text{tot}}} = 1 - \\frac{\\sum(y_i - \\hat{y}_i)^2}{\\sum(y_i - \\bar{y})^2}$$

━━ WERTEBEREICH
0 bis 1. $R^2 = 0{,}60$ bedeutet, dass das Modell 60% der Varianz in Y erklärt.

━━ INTERPRETATION
• $R^2 < 0{,}3$: Modell erklärt wenig Varianz — schwache Anpassung.
• $R^2 = 0{,}3$–$0{,}7$: Moderate Anpassung.
• $R^2 > 0{,}7$: Starke Anpassung — aber prüfen Sie auf Überanpassung bei vielen Prädiktoren.

━━ PORTFOLIO-KONTEXT
In der CAPM-Regression (Rendite ~ Markt) misst $R^2$, wie viel der Aktienrendite durch Marktbewegungen erklärt wird. Niedriges $R^2$ = idiosynkratisches Risiko dominiert.`,

  adjRSquared: `Adjustiertes $R^2$ — $R^2$ angepasst für die Anzahl der Prädiktoren. Bestraft das Hinzufügen von Prädiktoren, die das Modell nicht verbessern.

━━ FORMEL
$$R^2_{\\text{adj}} = 1 - \\frac{(1 - R^2)(n - 1)}{n - k - 1}$$

━━ INTERPRETATION
Immer $\\leq R^2$. Wenn Adj. $R^2$ beim Hinzufügen einer Variable deutlich sinkt, fügt diese Variable keine bedeutsame Erklärungskraft hinzu. Verwenden Sie Adj. $R^2$ (nicht $R^2$) zum Vergleich von Modellen mit unterschiedlicher Prädiktoranzahl.`,

  stdError: `Standardfehler der Schätzung — der durchschnittliche Abstand der beobachteten Werte von der Regressionslinie.

━━ FORMEL
$$SEE = \\sqrt{\\frac{\\sum(y_i - \\hat{y}_i)^2}{n - k - 1}}$$
wobei $k$ = Anzahl der Prädiktoren.

━━ INTERPRETATION
Kleiner = bessere Anpassung. In denselben Einheiten wie Y gemessen. Stellt den typischen Vorhersagefehler des Modells dar.`,

  durbinWatson: `Durbin-Watson-Statistik — testet auf Autokorrelation in Regressionsresiduen.

━━ FORMEL
$$DW = \\frac{\\sum_{t=2}^{n}(e_t - e_{t-1})^2}{\\sum_{t=1}^{n} e_t^2}$$
wobei $e_t$ = Residuum zum Zeitpunkt $t$.

━━ WERTEBEREICH
0 bis 4.
• $\\approx 2$: Keine Autokorrelation (gut).
• $< 1{,}5$: Positive Autokorrelation (Residuen tendieren zusammen — häufig bei Zeitreihen).
• $> 2{,}5$: Negative Autokorrelation.

━━ PORTFOLIO-KONTEXT
Kritisch für Zeitreihen-Regressionen. Positive Autokorrelation bläht $R^2$ auf und lässt Koeffizienten signifikanter erscheinen. Bei D-W weit von 2: verzögerte Variablen oder Newey-West-Standardfehler erwägen.`,

  ssRegression: `Quadratsumme (Regression) — die durch das Modell erklärte Varianz. $SS_R = \\sum (\\hat{y}_i - \\bar{y})^2$. Höher = das Modell erfasst mehr Varianz.`,

  ssResidual: `Quadratsumme (Residuen) — die nicht erklärte Varianz (Fehler). $SS_E = \\sum (y_i - \\hat{y}_i)^2$. Niedriger = bessere Anpassung.`,

  ssTotal: `Quadratsumme (Gesamt) — Gesamtvarianz in Y. $SS_T = SS_R + SS_E = \\sum (y_i - \\bar{y})^2$. $R^2 = SS_R / SS_T$.`,

  fStatistic: `$F$-Statistik — testet, ob das Gesamtregressionsmodell signifikant ist.

━━ FORMEL
$$F = \\frac{SS_R \\, / \\, k}{SS_E \\, / \\, (n - k - 1)}$$
wobei $k$ = Anzahl der Prädiktoren.

━━ INTERPRETATION
Testet $H_0$: Alle Koeffizienten = 0 (Modell ist nutzlos).
$p < 0{,}05$ → Das Modell erklärt signifikant mehr Varianz als ein Mittelwert-Modell.
Signifikant ≠ praktisch nützlich — prüfen Sie auch $R^2$ und einzelne Koeffizienten.`,

  coefficientB: `$B$ (Unstandardisierter Koeffizient) — die vorhergesagte Änderung in Y bei einer Einheitserhöhung in X, unter Konstanthaltung aller anderen Prädiktoren.

━━ INTERPRETATION
$B = 0{,}5$ bedeutet: Für jede Erhöhung um 1 Einheit in X steigt Y um durchschnittlich 0,5 Einheiten. Die Konstante (Intercept) ist der vorhergesagte Wert von Y, wenn alle X = 0 sind.

━━ PORTFOLIO-KONTEXT
Im CAPM: Der Marktkoeffizient $B$ ist das Beta der Aktie. $B > 1$ = volatiler als der Markt, $B < 1$ = weniger volatil.`,

  coefficientBeta: `$\\beta$ (Standardisierter Koeffizient) — der Koeffizient ausgedrückt in Standardabweichungseinheiten.

━━ FORMEL
$$\\beta_j = B_j \\cdot \\frac{s_{X_j}}{s_Y}$$

━━ INTERPRETATION
$\\beta = 0{,}4$ bedeutet: Eine Erhöhung um 1 Standardabweichung in X sagt eine Erhöhung um 0,4 SD in Y vorher. Verwenden Sie $\\beta$ zum Vergleich der relativen Wichtigkeit von Prädiktoren, unabhängig von deren Originalskalen. $\\beta$ für die Konstante ist immer 0.`,

  coefficientSE: `Standardfehler von $B$ — der Standardfehler des Regressionskoeffizienten $B$.

━━ INTERPRETATION
Misst die Präzision der $B$-Schätzung. Ein großer SE relativ zu $B$ bedeutet eine ungenaue Schätzung. $t = B / SE$ — kleinerer SE produziert größere $t$-Werte.`,

  coefficientT: `$t$-Statistik für einen Regressionskoeffizienten — testet $H_0$: $B = 0$ (der Prädiktor hat keinen Effekt).

━━ FORMEL
$$t = \\frac{B}{SE(B)}$$

━━ INTERPRETATION
$|t| > 2$ entspricht ungefähr $p < 0{,}05$ (exakte Schwelle hängt von den Freiheitsgraden ab). Größerer $|t|$ = stärkerer Beleg, dass dieser Prädiktor relevant ist.`,

  coefficientP: `Sig. (p-Wert für Koeffizient) — die Wahrscheinlichkeit, dass $B = 0$ gegeben die Daten.

━━ INTERPRETATION
$p < 0{,}05$ → Der Koeffizient unterscheidet sich signifikant von null → der Prädiktor trägt zum Modell bei. $p \\geq 0{,}05$ → Unzureichender Beleg, dass dieser Prädiktor relevant ist (Entfernung erwägen).`,

  coefficientCI: `95%-Konfidenzintervall für B — der Bereich, in dem der wahre Koeffizient wahrscheinlich liegt.

━━ FORMEL
$$B_j \\pm t_{\\alpha/2,\\, n-k-1} \\cdot SE(B_j)$$

━━ INTERPRETATION
Wenn das KI die Null enthält, ist der Koeffizient auf dem 5%-Niveau NICHT signifikant. Schmales KI = präzise Schätzung. Breites KI = unsichere Schätzung (mehr Daten nötig).`,

  residualsPlot: `Residuen vs. Vorhergesagte — Diagnosediagramm für Regressionsvoraussetzungen.

━━ WIE MAN ES LIEST
• Gut: Zufällige Streuung ohne Muster → Voraussetzungen erfüllt.
• Trichterform (an einem Ende breiter): Heteroskedastizität — Varianz ist nicht konstant.
• Gekrümmtes Muster: Nicht-lineare Beziehung — ein lineares Modell ist möglicherweise nicht geeignet.
• Cluster oder Trends: Autokorrelation oder ausgelassene Variable.

━━ MAßNAHMEN
Bei Mustern: Transformation der Variablen (log), polynomiale Terme hinzufügen oder robuste/gewichtete Regression verwenden.`,

  // ══════════════════════════════════════════════════════════
  // HÄUFIGKEITEN
  // ══════════════════════════════════════════════════════════

  frequency: `Häufigkeit — die Anzahl der Beobachtungen in dieser Kategorie oder Klasse.

━━ INTERPRETATION
Bei stetigen Daten werden Werte in Klassen gruppiert. Das Häufigkeitshistogramm visualisiert diese Verteilung. Hohe Balken repräsentieren dicht besetzte Wertebereiche.`,

  percent: `Prozent — der Anteil der Gesamtbeobachtungen (einschließlich fehlender Werte) in dieser Kategorie.
Formel: (Häufigkeit / Gesamt-N) × 100.`,

  validPercent: `Gültige Prozent — der Anteil basierend nur auf nicht-fehlenden Beobachtungen.
Formel: (Häufigkeit / Gültiges N) × 100. Weicht von Prozent ab, wenn fehlende Werte vorliegen.`,

  cumulativePercent: `Kumulierte Prozent — laufende Summe der gültigen Prozentanteile. Erreicht 100% beim letzten Wert.

━━ INTERPRETATION
Nützlich zum Auffinden von Perzentilen. Der Wert, bei dem die kumulative Prozentzahl 50% überschreitet, ist ungefähr der Median.`,

  distinctValues: `Anzahl der einzigartigen beobachteten Werte. Hohe Anzahl spricht für stetige Daten; niedrige Anzahl für kategoriale Daten oder begrenzte Auflösung.`,

  // ══════════════════════════════════════════════════════════
  // DIAGRAMME
  // ══════════════════════════════════════════════════════════

  histogram: `Histogramm — zeigt die Verteilungsform durch Gruppierung der Werte in Klassen. Höhe = Häufigkeit.

━━ WORAUF ACHTEN
• Form: Symmetrisch, linksschief, rechtsschief, bimodal?
• Ausreißer: Isolierte Balken weit vom Zentrum entfernt.
• Streuung: Breites Histogramm = hohe Variabilität, schmal = konzentriert.
• Normal: Glockenförmig und symmetrisch = annähernd normalverteilt.

━━ PORTFOLIO-KONTEXT
Renditeverteilungen sind typischerweise glockenförmig, aber mit schwereren Rändern als die Normalverteilung (leptokurtisch). Achten Sie auf Asymmetrie — linksschiefe Renditen deuten auf mehr Crash-Risiko hin.`,

  boxplot: `Boxplot — zeigt die Fünf-Zahlen-Zusammenfassung: Min, Q1, Median, Q3, Max, plus Ausreißer.

━━ ANATOMIE
• Box: reicht von Q1 bis Q3 (mittlere 50% der Daten = IQR).
• Linie in der Box: Median.
• Whisker: erstrecken sich bis zum extremsten Datenpunkt innerhalb von 1,5 × IQR.
• Punkte jenseits der Whisker: Ausreißer.

━━ INTERPRETATION
• Box-Position: Wo die meisten Daten liegen.
• Box-Länge: Datenstreuung (IQR).
• Whisker-Asymmetrie: Deutet auf Schiefe hin.
• Ausreißer-Anzahl: Viele Punkte jenseits der Whisker deuten auf schwer-randige Daten hin.

━━ PORTFOLIO-KONTEXT
Vergleichen Sie Boxplots nebeneinander, um zu sehen, wie Asset-Renditen sich in Bezug auf Lage, Streuung und Randverhalten unterscheiden.`,

  extremeValues: `Die 5 niedrigsten (und optional 5 höchsten) beobachteten Werte.

━━ INTERPRETATION
Extremwerte können sein:
• Legitime Extremereignisse (Marktcrashs, Gewinnüberraschungen).
• Datenfehler (falsche Dezimalstellen, Währungsinkongruenzen).
Untersuchen Sie Extremwerte immer, bevor Sie fortgeschrittene Analysen durchführen. Überlegen Sie, ob sie einbezogen, korrigiert oder ausgeschlossen werden sollten.`,

  // ══════════════════════════════════════════════════════════
  // T-TEST-KENNZAHLEN
  // ══════════════════════════════════════════════════════════

  tStatistic: `$t$-Statistik — misst, wie viele Standardfehler die Schätzung vom Nullhypothesenwert entfernt ist.

━━ FORMEL
Allgemein: $t = \\dfrac{\\text{Schätzung} - H_0\\text{-Wert}}{\\text{Standardfehler}}$
Einstichprobe: $t = \\dfrac{\\bar{x} - \\mu_0}{s / \\sqrt{n}}$
Zwei Stichproben: $t = \\dfrac{\\bar{x}_1 - \\bar{x}_2}{SE_{\\text{diff}}}$

━━ INTERPRETATION
• $|t| > 2$ entspricht ungefähr $p < 0{,}05$ (exakt abhängig von $df$).
• Größerer $|t|$ = stärkerer Beleg gegen $H_0$.
• Vorzeichen von $t$: positiv → Schätzung > Nullwert; negativ → Schätzung < Nullwert.

━━ IN DIESER APP
Die $t$-Statistik erscheint in Einstichproben-T, Unabhängiger T, Gepaarter T und Regressionsausgaben. Betrachten Sie sie immer zusammen mit p-Wert, KI und Effektgröße.`,

  cohensD: `Cohens $d$ — standardisierte Effektgröße, die die Magnitude des Unterschieds misst.

━━ FORMEL
$$d = \\frac{|\\text{Mittelwertdifferenz}|}{s}$$

━━ RICHTWERTE
• $|d| \\approx 0{,}2$: Kleiner Effekt — statistisch nachweisbar, aber praktisch gering.
• $|d| \\approx 0{,}5$: Mittlerer Effekt — merklich und potenziell bedeutsam.
• $|d| \\approx 0{,}8$: Großer Effekt — substanziell und praktisch wichtig.

━━ WARUM ES WICHTIG IST
Ein signifikanter p-Wert sagt, dass ein Effekt EXISTIERT, aber nicht WIE GROSS er ist. Bei großem N können selbst trivial kleine Unterschiede „signifikant" sein. Cohens d zeigt, ob der Effekt es wert ist, beachtet zu werden.

━━ PORTFOLIO-KONTEXT
d = 0,2 für die Renditedifferenz zwischen zwei Strategien bedeutet: Der Unterschied ist real, aber klein — er rechtfertigt möglicherweise nicht die Transaktionskosten eines Wechsels.`,

  leveneTest: `Levene-Test — testet, ob die Varianzen von zwei oder mehr Gruppen gleich sind (Varianzhomogenität).

━━ FORMEL
$$W = \\frac{(N - k)}{(k - 1)} \\cdot \\frac{\\sum_{i=1}^{k} N_i (\\bar{Z}_{i\\cdot} - \\bar{Z}_{\\cdot\\cdot})^2}{\\sum_{i=1}^{k} \\sum_{j=1}^{N_i} (Z_{ij} - \\bar{Z}_{i\\cdot})^2}$$
wobei $Z_{ij} = |X_{ij} - \\tilde{X}_i|$ (Median-basierte Variante).

━━ HYPOTHESEN
$H_0$: $\\sigma_1^2 = \\sigma_2^2$ (Varianzen sind gleich)
$H_1$: $\\sigma_1^2 \\neq \\sigma_2^2$ (Varianzen unterscheiden sich)

━━ INTERPRETATION
• p ≥ 0,05 → Gleiche Varianzen können angenommen werden → Standard-Test (gepoolt) verwenden.
• p < 0,05 → Varianzen sind signifikant unterschiedlich → Welch-Test (ungleiche Varianzen) verwenden.

━━ IN DIESER APP
Der Levene-Test wird automatisch für Unabhängige T-Tests und ANOVA berechnet. Er bestimmt, welche Testergebniszeile zu interpretieren ist.`,

  welchT: `Welch's T-Test — eine Variante des unabhängigen T-Tests, die KEINE gleichen Varianzen voraussetzt.

━━ FORMEL
$$t = \\frac{\\bar{x}_1 - \\bar{x}_2}{\\sqrt{\\frac{s_1^2}{n_1} + \\frac{s_2^2}{n_2}}}$$
mit Satterthwaite-approximierten Freiheitsgraden.

━━ WANN VERWENDEN
Wenn der Levene-Test signifikant ist (p < 0,05), also die Gruppenvarianzen sich signifikant unterscheiden. Welch's Test verwendet Satterthwaite-approximierte Freiheitsgrade.

━━ IN DIESER APP
Beide Ergebnisse (gleiche und ungleiche Varianzen angenommen) werden immer angezeigt. Prüfen Sie zuerst den Levene-Test, dann lesen Sie die entsprechende Zeile ab.`,

  meanDifference: `Mittelwertdifferenz — der Unterschied zwischen dem Stichprobenmittelwert und dem Vergleichswert.

━━ KONTEXT
• Einstichproben-T: Mittelwert − Testwert ($\\mu_0$).
• Unabhängiger T: $\\bar{x}_1 - \\bar{x}_2$.
• Gepaarter T: Mittelwert der gepaarten Differenzen.
Das Vorzeichen gibt die Richtung an. Das KI gibt den plausiblen Bereich für die wahre Differenz an.`,

  // ══════════════════════════════════════════════════════════
  // ANOVA-KENNZAHLEN
  // ══════════════════════════════════════════════════════════

  anovaF: `$F$-Statistik (ANOVA) — Verhältnis der Zwischen-Gruppen-Varianz zur Innerhalb-Gruppen-Varianz.

━━ FORMEL
$$F = \\frac{MS_{\\text{zwischen}}}{MS_{\\text{innerhalb}}}$$

━━ INTERPRETATION
• $F \\approx 1$: Gruppen sind ähnlich (Zwischen-Gruppen-Varianz ≈ Innerhalb-Gruppen-Varianz).
• $F \\gg 1$: Mindestens eine Gruppe unterscheidet sich signifikant.
• $p < 0{,}05$: $H_0$ gleicher Mittelwerte verwerfen. Aber $F$ sagt nicht, WELCHE Gruppen sich unterscheiden — Post-hoc-Tests prüfen.`,

  etaSquared: `$\\eta^2$ (Eta-Quadrat) — Anteil der Gesamtvarianz, der durch den Gruppierungsfaktor erklärt wird.

━━ FORMEL
$$\\eta^2 = \\frac{SS_{\\text{zwischen}}}{SS_{\\text{gesamt}}}$$

━━ RICHTWERTE
0,01 = klein, 0,06 = mittel, 0,14 = groß.

━━ INTERPRETATION
$\\eta^2 = 0{,}10$ bedeutet 10% der Gesamtvarianz in der abhängigen Variable ist auf die Gruppenzugehörigkeit zurückzuführen. Hinweis: $\\eta^2$ tendiert dazu, den Populationseffekt zu überschätzen — verwenden Sie $\\omega^2$ für eine weniger verzerrte Schätzung.`,

  omegaSquared: `$\\omega^2$ (Omega-Quadrat) — weniger verzerrte Schätzung der Effektgröße als $\\eta^2$.

━━ FORMEL
$$\\omega^2 = \\frac{SS_{\\text{zwischen}} - (k-1) \\cdot MS_{\\text{innerhalb}}}{SS_{\\text{gesamt}} + MS_{\\text{innerhalb}}}$$

━━ INTERPRETATION
Gleiche Richtwerte wie $\\eta^2$ (0,01 klein, 0,06 mittel, 0,14 groß). $\\omega^2$ korrigiert für die Anzahl der Gruppen und wird in Forschungsberichten bevorzugt.`,

  bonferroni: `Bonferroni Post-Hoc-Test — paarweise Gruppenvergleiche mit angepassten $p$-Werten.

━━ FUNKTIONSWEISE
Nach einem signifikanten ANOVA-$F$-Test vergleicht Bonferroni jedes Gruppenpaar und passt die $p$-Werte nach oben an, um für multiples Testen zu kontrollieren.

━━ FORMEL
$$p_{\\text{adj}} = \\min\\!\\left(p_{\\text{roh}} \\times \\binom{k}{2},\\; 1\\right)$$
wobei $k$ = Anzahl der Gruppen, $\\binom{k}{2}$ = Anzahl der paarweisen Vergleiche.

━━ INTERPRETATION
Wenn angepasstes $p < 0{,}05$ für ein bestimmtes Paar → diese zwei Gruppen unterscheiden sich signifikant. Bonferroni ist konservativ — er übersieht möglicherweise echte Unterschiede (geringe Power), schützt aber vor falsch-positiven Ergebnissen.`,

  // ══════════════════════════════════════════════════════════
  // CHI-QUADRAT / KREUZTABELLE
  // ══════════════════════════════════════════════════════════

  chiSquared: `Pearson $\\chi^2$ (Chi-Quadrat) — testet, ob zwei kategoriale Variablen unabhängig sind.

━━ FORMEL
$$\\chi^2 = \\sum \\frac{(O_i - E_i)^2}{E_i}$$
$df = (r - 1)(c - 1)$

━━ INTERPRETATION
• $p < 0{,}05$ → Die Variablen sind assoziiert (nicht unabhängig).
• $p \\geq 0{,}05$ → Keine signifikante Assoziation gefunden.
Große $\\chi^2$-Werte deuten auf starke Abweichungen von dem hin, was bei Unabhängigkeit erwartet würde.

━━ VORAUSSETZUNGEN
Erwartete Häufigkeit $\\geq 5$ in mindestens 80% der Zellen. Andernfalls können die Ergebnisse unzuverlässig sein.`,

  likelihoodRatio: `Likelihood-Ratio-Test — Alternative zum Pearson $\\chi^2$ für den Unabhängigkeitstest.

━━ FORMEL
$$G^2 = 2 \\sum O_i \\ln\\!\\left(\\frac{O_i}{E_i}\\right)$$

━━ WANN VERWENDEN
Geeigneter als Pearson $\\chi^2$ bei kleinen erwarteten Häufigkeiten. Genauer für Tabellen mit vielen Zellen oder spärlichen Daten.`,

  cramersV: `Cramér's $V$ — Effektgröße für den $\\chi^2$-Assoziationstest. Funktioniert für jede Tabellengröße.

━━ FORMEL
$$V = \\sqrt{\\frac{\\chi^2}{n \\cdot (\\min(r, c) - 1)}}$$
wobei $r$ = Zeilen, $c$ = Spalten.

━━ WERTEBEREICH
0 (keine Assoziation) bis 1 (perfekte Assoziation).

━━ RICHTWERTE
0,1 = klein, 0,3 = mittel, 0,5 = groß.

━━ WANN VERWENDEN
Verwenden Sie Cramér's V für Tabellen größer als 2×2. Für 2×2-Tabellen ist Phi äquivalent.`,

  phi: `Phi ($\\varphi$) Koeffizient — Effektgröße für 2×2-Kontingenztabellen.

━━ FORMEL
$$\\varphi = \\sqrt{\\frac{\\chi^2}{n}}$$

━━ WERTEBEREICH
$-1$ bis $+1$ (wie Pearson $r$). Äquivalent zur Pearson-Korrelation zwischen zwei dichotomen Variablen. Für Tabellen größer als 2×2 verwenden Sie stattdessen Cramér's $V$.`,

  adjResidual: `Adjustiertes standardisiertes Residuum — zeigt, welche Zellen signifikant von den erwarteten Häufigkeiten abweichen.

━━ FORMEL
$$d_{ij} = \\frac{O_{ij} - E_{ij}}{\\sqrt{E_{ij}(1 - p_{i\\cdot})(1 - p_{\\cdot j})}}$$
wobei $p_{i\\cdot} = R_i/N$, $p_{\\cdot j} = C_j/N$.

━━ INTERPRETATION
• |Wert| > 1,96: Diese Zelle weicht signifikant von der Erwartung unter Unabhängigkeit ab (p < 0,05).
• |Wert| > 2,58: Sehr signifikant (p < 0,01).
• Positiv: Zelle ist überrepräsentiert. Negativ: Unterrepräsentiert.
Verwenden Sie adjustierte Residuen, um zu identifizieren, WO die Assoziation liegt, nicht nur OB eine existiert.`,

  // ══════════════════════════════════════════════════════════
  // PARTIELLE KORRELATION
  // ══════════════════════════════════════════════════════════

  partialCorr: `Partielle Korrelation — die Korrelation zwischen zwei Variablen nach Entfernung des linearen Effekts einer oder mehrerer Kontrollvariablen.

━━ FORMEL
$$r_{XY \\cdot Z} = \\frac{r_{XY} - r_{XZ} \\cdot r_{YZ}}{\\sqrt{(1 - r_{XZ}^2)(1 - r_{YZ}^2)}}$$
(partielle Korrelation erster Ordnung; höhere Ordnungen erfordern rekursive Anwendung oder Matrixinversion)

━━ INTERPRETATION
• Partielle r ≈ Nullter-Ordnung-r: Die Kontrollvariable hat wenig Einfluss.
• Partielle r < Nullter-Ordnung-r: Ein Teil der ursprünglichen Korrelation war konfundiert.
• Partielle r ≈ 0: Die ursprüngliche Beziehung war vollständig durch die Kontrollvariable bedingt (Scheinkorrelation).

━━ IN DIESER APP
Die letzte ausgewählte Variable wird als Kontrollvariable behandelt. Alle anderen ausgewählten Variablen werden miteinander korreliert, wobei für sie kontrolliert wird.`,

  zeroOrderCorr: `Nullter-Ordnung (Bivariate) Korrelation — die Standard-Pearson-Korrelation ohne Kontrolle für andere Variablen.

━━ VERGLEICH
Vergleichen Sie Nullter-Ordnung-Korrelationen mit partiellen Korrelationen, um zu sehen, wie viel der ursprünglichen Beziehung durch die Kontrollvariable erklärt wird. Große Unterschiede deuten auf Konfundierung hin.`,

  // ══════════════════════════════════════════════════════════
  // LOGISTISCHE REGRESSION
  // ══════════════════════════════════════════════════════════

  logisticRegressionGuide: `Die Logistische Regression modelliert die Wahrscheinlichkeit eines binären Ergebnisses (0/1) als Funktion einer oder mehrerer Prädiktorvariablen.

━━ WANN VERWENDEN
• Die abhängige Variable ist binär (z.B. steigend/fallend, Ausfall/kein Ausfall, Kauf/Verkauf).
• Sie möchten die Wahrscheinlichkeit eines Ereignisses schätzen.
• Prädiktoren können stetig, ordinal oder kategorial sein.

━━ MODELL
Die logistische Funktion (Sigmoid) bildet lineare Prädiktoren auf Wahrscheinlichkeiten ab:
$$P(Y=1 \\mid X) = \\frac{1}{1 + e^{-(\\beta_0 + \\beta_1 X_1 + \\dots + \\beta_k X_k)}}$$

Der Logit (Log-Odds):
$$\\ln\\!\\left(\\frac{P}{1-P}\\right) = \\beta_0 + \\beta_1 X_1 + \\dots + \\beta_k X_k$$

━━ WICHTIGE KENNZAHLEN
• Odds Ratio ($e^{\\beta}$): Bei einer Einheit Anstieg in $X$ multiplizieren sich die Odds von $Y=1$ mit $e^{\\beta}$.
• Log-Likelihood & Devianz: Gesamtmodellanpassung. Vergleich mit dem Nullmodell.
• Pseudo-$R^2$ (Nagelkerke / McFadden): Analog zu $R^2$ in der linearen Regression.
• Klassifikationstabelle: Wie gut das Modell Fälle klassifiziert (Sensitivität, Spezifität, Genauigkeit).
• Wald-Test: Testet die Signifikanz jedes Prädiktors ($z = \\beta / SE$).
• Hosmer-Lemeshow-Test: Anpassungsgüte über Dezile der vorhergesagten Wahrscheinlichkeit.

━━ DATENANFORDERUNGEN
• Abhängige Variable: binär (genau 2 Werte).
• Keine perfekte Multikollinearität unter den Prädiktoren.
• Verhältnis Ereignisse zu Prädiktoren: mindestens 10–20 Ereignisse pro Prädiktorvariable.
• N ≥ 100 generell empfohlen.

━━ VERWENDUNG IN DIESER APP
1. Wählen Sie „Logistic" unter Analyse → Regression.
2. Die erste Variable = binäre abhängige Variable.
3. Alle weiteren Variablen = Prädiktoren.
4. Klicken Sie ▶ Ausführen. Ausgabe zeigt Koeffizienten, Odds Ratios, Wald-Tests und Modellanpassung.

━━ PORTFOLIO-KONTEXT
Verwenden Sie es zur Vorhersage von Ereigniswahrscheinlichkeiten: Marktregime (Bullen-/Bärenmarkt), Aktienausfall, Gewinnübertreffen/-verfehlen. Kombinieren Sie mit Feature Engineering (Momentum, Volatilität) für Alpha-Signale.

━━ HÄUFIGE FALLSTRICKE
• Bei stark unausgewogenen Gruppen (z.B. 95%/5%) verwenden Sie gewichtete Schätzung oder passen Sie den Klassifikationsschwellenwert an.
• Ausreißer in Prädiktoren können die Schätzungen verzerren — prüfen Sie Leverage- und Einflussdiagnostik.
• Logistische Regression nimmt Linearität des Logits an, nicht der Rohwahrscheinlichkeiten.`,

  logitOddsRatio: `Odds Ratio ($e^{\\beta}$) — die multiplikative Änderung der Odds von $Y=1$ bei einem Anstieg des Prädiktors um eine Einheit.

━━ FORMEL
$$OR_j = e^{\\beta_j}$$

━━ INTERPRETATION
• OR = 1,0: Kein Effekt.
• OR > 1,0: Höhere Odds des Ereignisses. OR = 2,5 bedeutet 150% höhere Odds.
• OR < 1,0: Niedrigere Odds. OR = 0,5 bedeutet 50% niedrigere Odds.
• Konfidenzintervall: Wenn das 95%-KI 1,0 einschließt, ist der Effekt nicht signifikant.`,

  logitPseudoR2: `Pseudo-$R^2$ — misst, wie gut das logistische Modell das Ergebnis im Vergleich zu einem Nullmodell (nur Intercept) erklärt.

━━ FORMEL
$$R^2_{\\text{McF}} = 1 - \\frac{\\ln L_{\\text{Modell}}}{\\ln L_{\\text{Null}}}$$

━━ VARIANTEN
• McFadden: $1 - \\frac{\\text{LL}_{\\text{Modell}}}{\\text{LL}_{\\text{Null}}}$. Werte > 0,2 deuten auf gute Anpassung hin.
• Nagelkerke: Skaliert auf 0–1. Am häufigsten berichtet.
• Cox & Snell: Hat ein Maximum < 1, weniger intuitiv.`,

  logitClassification: `Klassifikationstabelle — zeigt vorhergesagte vs. beobachtete Ergebnisse.

━━ KENNZAHLEN
• Sensitivität (True Positive Rate): % der tatsächlichen Positiven, die korrekt vorhergesagt wurden.
• Spezifität (True Negative Rate): % der tatsächlichen Negativen, die korrekt vorhergesagt wurden.
• Gesamtgenauigkeit: % aller Fälle, die korrekt klassifiziert wurden.
• Standardschwellenwert: 0,5 (kann für kostensensitive Anwendungen angepasst werden).`,

  // ══════════════════════════════════════════════════════════
  // POLYNOMIALE REGRESSION
  // ══════════════════════════════════════════════════════════

  polynomialRegressionGuide: `Die Polynomiale Regression passt eine kurvenlineare Beziehung an, indem polynomiale Terme (quadratisch, kubisch usw.) des Prädiktors hinzugefügt werden.

━━ WANN VERWENDEN
• Das Streudiagramm zeigt eine gekrümmte (nicht-lineare) Beziehung.
• Die Pearson-Korrelation ist niedrig, aber die Beziehung ist deutlich sichtbar.
• Sie möchten abnehmende Erträge, U-Formen oder S-Kurven mathematisch modellieren.

━━ MODELL
$$Y = \\beta_0 + \\beta_1 X + \\beta_2 X^2 + \\beta_3 X^3 + \\dots + \\beta_d X^d + \\varepsilon$$
wobei $d$ = Polynomgrad (2 = quadratisch, 3 = kubisch usw.).

━━ WICHTIGE KENNZAHLEN
• $R^2$ und Adjusted $R^2$: Vergleichen Sie über Polynomgrade — verwenden Sie den Grad, bei dem Adj. $R^2$ seinen Höhepunkt erreicht.
• F-Test für den höchsten Term: Testet, ob die nächste Stufe die Anpassung signifikant verbessert.
• AIC / BIC: Niedriger = besseres Modell. Bestraft Komplexität zur Vermeidung von Überanpassung.
• Residuenplot: Sollte zufällige Streuung zeigen (kein verbleibendes Muster).

━━ DATENANFORDERUNGEN
• Stetige abhängige und unabhängige Variablen.
• N ≥ 15 pro Polynomgrad.
• Vermeiden Sie hohe Grade ($d > 4$) — Risiko schwerer Überanpassung.
• Zentrieren Sie den Prädiktor ($X - \\bar{X}$), um Multikollinearität zwischen Polynomtermen zu reduzieren.

━━ VERWENDUNG IN DIESER APP
1. Wählen Sie „Polynomial" unter Analyse → Regression.
2. Erste Variable = abhängig, zweite = unabhängig.
3. Wählen Sie den Polynomgrad (Standard: 2 = quadratisch).
4. Klicken Sie ▶ Ausführen. Ausgabe zeigt Koeffizienten, Anpassungsstatistiken und Kurve über dem Streudiagramm.

━━ PORTFOLIO-KONTEXT
Verwenden Sie es zur Modellierung nicht-linearer Beziehungen: Risiko-Rendite-Kurven, Volatilitäts-Smiles, Konvexität bei Anleihenpreisen, abnehmender Diversifikationsnutzen bei steigender Anlagezahl.

━━ HÄUFIGE FALLSTRICKE
• Höherer Grad ≠ besseres Modell. Ein Polynom 10. Grades passt perfekt auf 11 Punkte, sagt aber schrecklich vorher.
• Polynommodelle extrapolieren wild außerhalb des Datenbereichs.
• Erwägen Sie alternative nicht-lineare Modelle (Log, Exponential, Spline), wenn die Theorie eine spezifische Funktionsform nahelegt.`,

  polyDegree: `Polynomgrad ($d$) — die höchste Potenz des Prädiktors im Modell.

━━ TYPISCHE WERTE
• $d = 2$ (Quadratisch): U-Form oder invertierte U-Form. Am häufigsten.
• $d = 3$ (Kubisch): S-Form oder Wendepunkt.
• $d = 4+$: Selten verwendet; hohes Überanpassungsrisiko.`,

  // ══════════════════════════════════════════════════════════
  // KOVARIANZMATRIX
  // ══════════════════════════════════════════════════════════

  covarianceGuide: `Die Kovarianzmatrix zeigt die gemeinsame Variabilität zwischen jedem Variablenpaar. Im Gegensatz zur Korrelation ist die Kovarianz NICHT standardisiert — sie hängt von der Skala der Variablen ab.

━━ WANN VERWENDEN
• Portfolio-Optimierung (Markowitz): Die Varianz-Kovarianz-Matrix ist die zentrale Eingabe.
• Risikodekomposition: Die Kovarianz gibt an, wie viel ein Asset zur Portfolioverarianz beiträgt.
• Wenn Sie die Rohskala benötigen (z.B. Dollar-Renditen, nicht standardisierte Renditen).

━━ FORMEL
$$\\text{Cov}(X, Y) = \\frac{\\sum_{i=1}^{n} (x_i - \\bar{x})(y_i - \\bar{y})}{n - 1}$$

Beziehung zur Korrelation: $r_{XY} = \\frac{\\text{Cov}(X,Y)}{s_X \\cdot s_Y}$

━━ INTERPRETATION
• Positive Kovarianz: Variablen bewegen sich tendenziell in die gleiche Richtung.
• Negative Kovarianz: Variablen bewegen sich tendenziell in entgegengesetzte Richtungen.
• Null-Kovarianz: Keine lineare Co-Bewegung.
• Diagonale: Varianz jeder Variable ($\\text{Cov}(X, X) = \\text{Var}(X) = s_X^2$).
• Skalenabhängig: Cov(X,Y) hängt von den Einheiten von X und Y ab. Verwenden Sie Korrelation für standardisierten Vergleich.

━━ PORTFOLIO-VARIANZ
Für ein Portfolio mit Gewichten $w$:
$$\\sigma_p^2 = \\mathbf{w}^T \\boldsymbol{\\Sigma} \\mathbf{w}$$
wobei $\\boldsymbol{\\Sigma}$ die Kovarianzmatrix ist. Dies ist die Grundformel der Modernen Portfolio-Theorie.

━━ VERWENDUNG IN DIESER APP
1. Wählen Sie „Covariance" unter Analyse → Korrelieren.
2. Wählen Sie 2+ numerische Variablen.
3. Klicken Sie ▶ Ausführen. Ausgabe zeigt die Kovarianzmatrix mit Varianzen auf der Diagonalen.

━━ HÄUFIGE FALLSTRICKE
• Kovarianzmatrizen können nicht-positiv-definit sein bei fehlenden Daten oder mehr Variablen als Beobachtungen — dies lässt Optimierungen scheitern.
• Kurze Schätzfenster erzeugen instabile Kovarianzen. Verwenden Sie Schrumpfungsschätzer (Ledoit-Wolf) für bessere Out-of-Sample-Performance.`,

  covValue: `Kovarianz $\\text{Cov}(X, Y)$ — das durchschnittliche Produkt der Abweichungen vom Mittelwert für zwei Variablen.

━━ VORZEICHEN
• Positiv: Überdurchschnittliche Werte von X kommen tendenziell mit überdurchschnittlichen Werten von Y.
• Negativ: Überdurchschnittliches X kommt tendenziell mit unterdurchschnittlichem Y.
• Die Größe hängt von den Einheiten ab — nicht direkt vergleichbar über Variablenpaare mit unterschiedlichen Skalen.

━━ BEZIEHUNG ZUR KORRELATION
$r = \\text{Cov}(X,Y) / (s_X \\cdot s_Y)$. Die Korrelation ist die „standardisierte Kovarianz."`,

  // ══════════════════════════════════════════════════════════
  // KREUZKORRELATION (CCF)
  // ══════════════════════════════════════════════════════════

  crossCorrelationGuide: `Die Kreuzkorrelation (CCF) misst die Korrelation zwischen zwei Zeitreihen bei verschiedenen Zeitverschiebungen (Lags). Sie beantwortet: „Korreliert Reihe X zum Zeitpunkt $t$ mit Reihe Y zum Zeitpunkt $t + k$?"

━━ WANN VERWENDEN
• Identifizieren Sie Vorlauf-Nachlauf-Beziehungen zwischen Assets oder Wirtschaftsindikatoren.
• Läuft der S&P 500 dem DAX um einige Handelstage voraus?
• Sagt ein Makroindikator (VIX, Zinskurve) zukünftige Renditen vorher?

━━ FORMEL
$$CCF(k) = \\frac{\\sum_{t=1}^{N-k} (x_t - \\bar{x})(y_{t+k} - \\bar{y})}{\\sqrt{\\sum(x_t - \\bar{x})^2 \\cdot \\sum(y_t - \\bar{y})^2}}$$
wobei $k$ = Lag (positiv: X führt Y, negativ: Y führt X).

━━ INTERPRETATION
• Der CCF-Plot zeigt die Korrelation bei jedem Lag (typischerweise ±20 Lags).
• Gestrichelte Linien = 95%-Konfidenzbänder ($\\pm 1{,}96 / \\sqrt{N}$).
• Spitzen außerhalb der Bänder zeigen signifikante Vorlauf-Nachlauf-Beziehungen.
• Lag 0 = gewöhnliche gleichzeitige Korrelation.

━━ DATENANFORDERUNGEN
• Beide Reihen müssen stationär sein (konstanter Mittelwert und Varianz über die Zeit). Differenzierung kann nötig sein.
• Gleichmäßig verteilte Zeitintervalle.
• N ≥ 50 für zuverlässige Lag-Schätzung.

━━ VERWENDUNG IN DIESER APP
1. Wählen Sie „Cross-Correlation" unter Analyse → Korrelieren.
2. Wählen Sie genau 2 Zeitreihenvariablen.
3. Setzen Sie den maximalen Lag (Standard: 20).
4. Klicken Sie ▶ Ausführen. Ausgabe zeigt den CCF-Plot und eine Tabelle signifikanter Lags.

━━ PORTFOLIO-KONTEXT
Vorlauf-Nachlauf-Beziehungen sind zentral für Pairs Trading und Momentum-Strategien. Wenn Asset A konsistent Asset B um $k$ Perioden vorausläuft, kann dies ausnutzbar sein. Aber Vorsicht: Solche Beziehungen sind oft instabil und können Artefakte von Zeitzonen-Unterschieden oder Marktmikrostruktur sein.

━━ HÄUFIGE FALLSTRICKE
• Scheinbare Kreuzkorrelationen entstehen durch gemeinsame Trends. Testen Sie immer mit trendbereinigten / differenzierten Daten.
• Hochfrequenz: Vorlauf-Nachlauf kann Marktmikrostruktur widerspiegeln (Bid-Ask-Bounce), nicht Vorhersagbarkeit.
• Multiples Testen: Bei 40 getesteten Lags werden ~2 rein zufällig signifikant erscheinen.`,

  ccfLag: `Lag $k$ — die zeitliche Verschiebung zwischen den beiden Reihen.

━━ INTERPRETATION
• $k > 0$: X zum Zeitpunkt $t$ wird mit Y zum Zeitpunkt $t + k$ verglichen → X führt Y.
• $k < 0$: Y führt X.
• $k = 0$: Gleichzeitige Korrelation.`,

  ccfCoeff: `Kreuzkorrelationskoeffizient bei Lag $k$ — die Pearson-Korrelation zwischen $X_t$ und $Y_{t+k}$.

━━ WERTEBEREICH
−1 bis +1 (gleich wie reguläre Pearson-Korrelation).

━━ SIGNIFIKANZ
Werte außerhalb von $\\pm 1{,}96 / \\sqrt{N}$ sind auf dem 5%-Niveau statistisch signifikant.`,

  // ══════════════════════════════════════════════════════════
  // MANOVA
  // ══════════════════════════════════════════════════════════

  manovaGuide: `MANOVA (Multivariate Varianzanalyse) testet, ob sich Gruppenmittelwerte auf mehreren abhängigen Variablen gleichzeitig unterscheiden.

━━ WANN VERWENDEN
• Sie haben 2+ stetige abhängige Variablen und 1+ kategoriale Faktoren.
• Beispiel: Unterscheiden sich Growth-, Value- und Momentum-Aktien SOWOHL in der Rendite ALS AUCH in der Volatilität?
• Wenn separate ANOVAs den Fehler 1. Art aufblähen würden.

━━ WARUM NICHT EINFACH MEHRERE ANOVAs?
• MANOVA kontrolliert für Korrelationen zwischen AVs — es ist mächtiger, wenn AVs korreliert sind.
• Es kontrolliert die experimentweise Fehlerrate (5 separate ANOVAs bei $\\alpha = 0{,}05$ ergeben insgesamt $\\alpha \\approx 0{,}23$).
• Es kann Muster über Variablen hinweg erkennen, die einzelne ANOVAs übersehen.

━━ TESTSTATISTIKEN
| Statistik          | Beschreibung                                   | Am besten wenn              |
|:------------------:|:----------------------------------------------:|:---------------------------:|
| Pillais Spur       | Am robustesten gegen Verstöße                  | Kleines N, ungleiche Gruppen|
| Wilks' Lambda      | Am häufigsten (SPSS-Standard)                  | ≥ 3 Gruppen, großes N      |
| Hotellings Spur    | Am mächtigsten mit 2 Gruppen                   | Nur 2 Gruppen              |
| Roys größte Wurzel | Am mächtigsten, aber am wenigsten robust       | Eine dominante Dimension    |

━━ VORAUSSETZUNGEN
• Multivariate Normalverteilung der AVs innerhalb jeder Gruppe.
• Homogenität der Varianz-Kovarianz-Matrizen (Box-M-Test).
• Keine schwere Multikollinearität unter den AVs.
• Unabhängige Beobachtungen.

━━ VERWENDUNG IN DIESER APP
1. Wählen Sie „MANOVA" unter Analyse → Mittelwerte vergleichen.
2. Wählen Sie 2+ numerische abhängige Variablen, dann 1 Gruppierungsvariable.
3. Die letzte ausgewählte Variable wird als Faktor (Gruppe) behandelt.
4. Klicken Sie ▶ Ausführen. Ausgabe zeigt multivariate Tests, univariate ANOVAs und optionale Post-hoc-Vergleiche.

━━ PORTFOLIO-KONTEXT
Testen Sie, ob Portfolio-Kategorien (Sektor, Stil, Region) sich auf mehreren Risiko-Rendite-Kennzahlen gleichzeitig unterscheiden.`,

  pillaisTrace: `Pillais Spur — die robusteste MANOVA-Teststatistik.

━━ FORMEL
$$V = \\sum_{i=1}^{s} \\frac{\\lambda_i}{1 + \\lambda_i}$$
wobei $\\lambda_i$ die Eigenwerte von $\\mathbf{H}\\mathbf{E}^{-1}$ sind.

━━ WERTEBEREICH
0 bis 1. Größere Werte → stärkere Gruppentrennung.

━━ WANN VERWENDEN
Bevorzugt, wenn Voraussetzungen verletzt sind (nicht-normale Daten, ungleiche Gruppengrößen, ungleiche Kovarianzmatrizen).`,

  wilksLambda: `Wilks' Lambda ($\\Lambda$) — die am häufigsten verwendete MANOVA-Teststatistik.

━━ FORMEL
$$\\Lambda = \\prod_{i=1}^{s} \\frac{1}{1 + \\lambda_i} = \\frac{|\\mathbf{E}|}{|\\mathbf{H} + \\mathbf{E}|}$$

━━ WERTEBEREICH
0 bis 1. KLEINERE Werte = stärkerer Gruppeneffekt (Gegenteil von Pillai).

━━ INTERPRETATION
$\\Lambda = 1$: Keine Gruppenunterschiede. $\\Lambda \\approx 0$: Gruppen sind auf den AVs vollständig getrennt.`,

  // ══════════════════════════════════════════════════════════
  // CLUSTERANALYSE
  // ══════════════════════════════════════════════════════════

  clusterAnalysisGuide: `Die Clusteranalyse gruppiert Beobachtungen in Cluster, sodass Mitglieder innerhalb eines Clusters einander ähnlicher sind als Mitgliedern anderer Cluster.

━━ METHODEN
• K-Means: Ordnet N Beobachtungen K Clustern zu, indem die Innerhalb-Cluster-Quadratsumme minimiert wird. Schnell, skaliert gut. Erfordert die Angabe von K im Voraus.
• Hierarchisch (agglomerativ): Beginnt mit jeder Beobachtung als eigenem Cluster und fusioniert. Erzeugt ein Dendrogramm. Kein K-Wert im Voraus nötig.
• Wards Methode: Hierarchische Variante, die die Innerhalb-Cluster-Varianz bei jeder Fusion minimiert. Tendiert zu kompakten, gleichgroßen Clustern.

━━ WANN VERWENDEN
• Identifizieren Sie natürliche Gruppierungen in Renditen, Risikoprofilen oder Faktor-Exposures.
• Marktregime-Identifikation (Monate nach Volatilität + Renditen clustern).
• Peer-Group-Konstruktion (Aktien nach Fundamentaldaten clustern).

━━ WICHTIGE KONZEPTE
• Distanzmetrik: Euklidisch (am häufigsten), Manhattan, Mahalanobis.
• Linkage (hierarchisch): Single (nächster Nachbar), Complete (entferntester), Average, Wards.
• K-Auswahl: Ellbogenmethode (Innerhalb-Cluster-QS vs. K plotten), Silhouetten-Score, Gap-Statistik.

━━ DATENANFORDERUNGEN
• Alle Variablen müssen numerisch und üblicherweise standardisiert sein (z-Score oder Min-Max).
• Keine extremen Ausreißer (besonders für K-Means, das empfindlich auf Ausreißer reagiert).
• N sollte mindestens 10× die Anzahl der Cluster betragen.

━━ VERWENDUNG IN DIESER APP
1. Wählen Sie „Cluster Analysis" unter Analyse → Klassifizieren.
2. Wählen Sie 2+ numerische Variablen.
3. Wählen Sie die Methode (K-Means oder Hierarchisch) und Clusteranzahl.
4. Klicken Sie ▶ Ausführen. Ausgabe zeigt Clusterzuordnungen, Zentroide und eine Streudiagramm-/Dendrogramm-Visualisierung.

━━ PORTFOLIO-KONTEXT
• Clustern Sie Assets nach Risikofaktor-Exposure für regime-bewusste Allokation.
• Bauen Sie diversifizierte Portfolios, indem Sie ein Asset aus jedem Cluster auswählen.
• Erkennen Sie Marktregime durch Clustern von Zeitfenstern nach Volatilität + Korrelation.

━━ HÄUFIGE FALLSTRICKE
• K-Means ist empfindlich gegenüber der Initialisierung — führen Sie es mehrmals aus (die App verwendet k-means++).
• Cluster werden immer gefunden, auch in rein zufälligen Daten — validieren Sie mit Silhouetten-Scores.
• Standardisieren Sie Variablen vor dem Clustern, sonst dominieren Variablen mit größeren Skalen.`,

  silhouetteScore: `Silhouetten-Score — misst, wie ähnlich jede Beobachtung zu ihrem eigenen Cluster im Vergleich zum nächsten anderen Cluster ist.

━━ FORMEL
$$s(i) = \\frac{b(i) - a(i)}{\\max(a(i),\\, b(i))}$$
wobei $a(i)$ = mittlerer Intra-Cluster-Abstand, $b(i)$ = mittlerer Abstand zum nächsten Cluster.

━━ WERTEBEREICH
−1 bis +1.
• +1: Beobachtung passt gut zu ihrem Cluster und schlecht zu Nachbarn.
• 0: Beobachtung liegt auf der Grenze zwischen Clustern.
• −1: Beobachtung ist möglicherweise dem falschen Cluster zugeordnet.

━━ DURCHSCHNITTLICHER SILHOUETTEN-SCORE
Mittelwert über alle Beobachtungen. > 0,5 = gutes Clustering, > 0,7 = starke Struktur.`,

  // ══════════════════════════════════════════════════════════
  // DISKRIMINANZANALYSE
  // ══════════════════════════════════════════════════════════

  discriminantAnalysisGuide: `Die Lineare Diskriminanzanalyse (LDA) findet lineare Kombinationen von Variablen, die bekannte Gruppen am besten trennen. Wird sowohl für Klassifikation als auch für Dimensionsreduktion verwendet.

━━ WANN VERWENDEN
• Sie haben eine kategoriale abhängige Variable (Gruppenzugehörigkeit) und stetige Prädiktoren.
• Ziel: Gruppenzugehörigkeit vorhersagen oder verstehen, welche Variablen am besten diskriminieren.
• Beispiel: Welche Finanzkennzahlen unterscheiden am besten notleidende von gesunden Unternehmen?

━━ MODELL
LDA findet Diskriminanzfunktionen:
$$D = w_1 X_1 + w_2 X_2 + \\dots + w_k X_k$$
die das Verhältnis der Zwischen-Gruppen-Varianz zur Innerhalb-Gruppen-Varianz maximieren.

Anzahl der Funktionen = min(Anzahl Gruppen − 1, Anzahl Prädiktoren).

━━ WICHTIGE AUSGABEN
• Diskriminanzfunktionskoeffizienten: Die Gewichte ($w_i$) für jeden Prädiktor.
• Eigenwerte: Anteil der erklärten Varianz jeder Diskriminanzfunktion.
• Wilks' Lambda: Signifikanztest. Kleines $\\Lambda$ → gute Diskrimination.
• Klassifikationsergebnisse: Genauigkeitstabelle (vorhergesagte vs. tatsächliche Gruppenzugehörigkeit).
• Strukturmatrix: Korrelationen zwischen Prädiktoren und Diskriminanzfunktionen (zur Interpretation).

━━ VORAUSSETZUNGEN
• Multivariate Normalverteilung innerhalb jeder Gruppe.
• Gleiche Kovarianzmatrizen über Gruppen (Box-M-Test).
• Keine perfekte Multikollinearität.

━━ VERWENDUNG IN DIESER APP
1. Wählen Sie „Discriminant" unter Analyse → Klassifizieren.
2. Wählen Sie 2+ numerische Prädiktoren, dann 1 Gruppierungsvariable.
3. Die letzte Variable ist die Gruppenvariable.
4. Klicken Sie ▶ Ausführen. Ausgabe zeigt Funktionen, Klassifikationsgenauigkeit und ein Streudiagramm der Diskriminanzwerte.

━━ PORTFOLIO-KONTEXT
Sagen Sie Marktregime vorher, klassifizieren Sie Aktien in Risikokategorien oder bewerten Sie Unternehmen nach Ausfallwahrscheinlichkeit.

━━ LDA vs. LOGISTISCHE REGRESSION
• LDA nimmt multivariate Normalverteilung an — logistische Regression nicht.
• LDA behandelt 3+ Gruppen natürlich — logistische erfordert multinomiale Erweiterung.
• LDA und logistische Regression ergeben in der Praxis oft ähnliche Ergebnisse. Verwenden Sie logistische, wenn Voraussetzungen verletzt sind.`,

  // ══════════════════════════════════════════════════════════
  // KANONISCHE KORRELATION
  // ══════════════════════════════════════════════════════════

  canonicalCorrelationGuide: `Die Kanonische Korrelationsanalyse (CCA) findet die maximale Korrelation zwischen zwei MENGEN von Variablen — eine multivariate Verallgemeinerung von Pearsons $r$.

━━ WANN VERWENDEN
• Sie haben zwei Gruppen von Variablen (z.B. Risikokennzahlen vs. Renditekennzahlen) und möchten deren Gesamtbeziehung verstehen.
• Allgemeiner als Regression (mehrere Prädiktoren → eine AV) oder MANOVA (ein Faktor → mehrere AVs).

━━ FUNKTIONSWEISE
CCA findet Paare von Linearkombinationen (kanonische Variaten):
$$U = a_1 X_1 + a_2 X_2 + \\dots \\quad \\text{und} \\quad V = b_1 Y_1 + b_2 Y_2 + \\dots$$
sodass $\\text{Corr}(U, V)$ maximiert wird. Nachfolgende Paare sind orthogonal zu vorherigen.

━━ WICHTIGE AUSGABEN
• Kanonische Korrelationen ($R_c$): Die Korrelation für jedes kanonische Variatenpaar. Die erste ist die größte.
• Wilks' Lambda: Testet, ob kanonische Korrelationen signifikant sind.
• Kanonische Gewichte: Wie viel jede Originalvariable zu ihrer kanonischen Variate beiträgt.
• Redundanzindex: % der Varianz in einer Menge, die durch die kanonische Variate der anderen Menge erklärt wird.

━━ DATENANFORDERUNGEN
• Mindestens 2 Variablen in jeder Menge.
• Alle Variablen stetig (Intervall/Verhältnis).
• N ≥ 20 × (Gesamtzahl der Variablen).
• Multivariate Normalverteilung für Signifikanztests.

━━ VERWENDUNG IN DIESER APP
1. Wählen Sie „Canonical Corr." unter Analyse → Korrelieren.
2. Wählen Sie 4+ Variablen. Weisen Sie diese in den Optionen Menge 1 und Menge 2 zu.
3. Klicken Sie ▶ Ausführen. Ausgabe zeigt kanonische Korrelationen, Variaten und Redundanzanalyse.

━━ PORTFOLIO-KONTEXT
• Untersuchen Sie die Beziehung zwischen Fundamentalkennzahlen (KGV, KBV, ROE) und Risikokennzahlen (Volatilität, Beta, Drawdown).
• Verstehen Sie, wie Makroindikatoren (BIP, Zinsen, Inflation) gemeinsam mit Portfoliorenditen zusammenhängen.`,

  // ══════════════════════════════════════════════════════════
  // MULTIDIMENSIONALE SKALIERUNG (MDS)
  // ══════════════════════════════════════════════════════════

  mdsGuide: `Multidimensionale Skalierung (MDS) erstellt eine niedrigdimensionale Karte (2D oder 3D), in der Abstände zwischen Punkten die Unähnlichkeiten zwischen Beobachtungen approximieren.

━━ WANN VERWENDEN
• Visualisieren Sie hochdimensionale Daten in 2 oder 3 Dimensionen.
• Verstehen Sie die „Nähe" zwischen Assets, Sektoren oder Zeiträumen.
• Wenn PCA zu restriktiv ist (nimmt lineare Beziehungen an).

━━ TYPEN
• Klassisches (metrisches) MDS: Erhält das Verhältnis der Abstände. Äquivalent zu PCA auf einer Distanzmatrix.
• Nicht-metrisches MDS: Erhält nur die RANGORDNUNG der Abstände. Flexibler für ordinale Daten.

━━ WICHTIGE AUSGABEN
• Koordinatenplot: Jede Beobachtung als Punkt in 2D/3D. Nahe Punkte = ähnlich.
• Stress-Wert: Misst, wie gut die niedrigdimensionale Darstellung die ursprünglichen Abstände abbildet.
  — Stress < 0,05: Exzellent.
  — Stress < 0,10: Gut.
  — Stress < 0,20: Akzeptabel.
  — Stress > 0,20: Schlecht — die Karte ist irreführend.
• Shepard-Diagramm: Plottet Original- vs. reproduzierte Abstände. Punkte sollten auf einer Linie liegen.

━━ DATENANFORDERUNGEN
• Eine Distanz-/Unähnlichkeitsmatrix (berechnet aus numerischen Variablen).
• N ≥ 10. Mehr Dimensionen werden für mehr Objekte benötigt.

━━ VERWENDUNG IN DIESER APP
1. Wählen Sie „MDS" unter Analyse → Dimensionsreduktion.
2. Wählen Sie 3+ numerische Variablen.
3. Wählen Sie Dimensionen (Standard: 2) und Distanzmetrik.
4. Klicken Sie ▶ Ausführen. Ausgabe zeigt den 2D/3D-Koordinatenplot und Stress-Diagnostik.

━━ PORTFOLIO-KONTEXT
• Kartieren Sie Assets nach Renditeähnlichkeit — nahe Punkte sind austauschbar.
• Visualisieren Sie Regimewechsel durch Kartierung rollierender Zeitfenster.
• Identifizieren Sie Cluster ähnlicher Assets für Diversifikation.

━━ MDS vs. PCA
• PCA: Lineare Projektion, erhält maximale Varianz. Schnell, interpretierbare Achsen.
• MDS: Erhält Abstände/Unähnlichkeiten. Kann nicht-lineare Strukturen handhaben. Achsen sind nicht direkt interpretierbar.
• Verwenden Sie PCA, wenn Sie interpretierbare Komponenten wollen. Verwenden Sie MDS, wenn Sie eine visuelle Näherungskarte wollen.`,

  mdsStress: `Stress — Anpassungsgütemaß für MDS. Niedriger = besser.

━━ FORMEL
$$\\text{Stress} = \\sqrt{\\frac{\\sum (d_{ij} - \\hat{d}_{ij})^2}{\\sum d_{ij}^2}}$$
wobei $d_{ij}$ = Originalabstand, $\\hat{d}_{ij}$ = reproduzierter Abstand in der Karte.

━━ RICHTWERTE
< 0,05 exzellent, < 0,10 gut, < 0,20 akzeptabel, > 0,20 schlecht.`,
};
