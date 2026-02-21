/* ============================================================
   STAT GLOSSARY — Searchable statistical terms dictionary
   ============================================================
   A compact, searchable glossary of statistical & analytical
   terms.  Can be embedded inside InfoTip modals or used
   stand-alone on the Analysis tab.

   Usage:
     <StatGlossary />                     ← full embedded mode
     <StatGlossary compact />             ← collapsed, button-only
   ============================================================ */

import { type FC, useState, useMemo, useCallback, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { MathText } from './MathText';

/* ── Glossary Data ────────────────────────────────────────── */

export interface GlossaryEntry {
  term: string;
  aka?: string;           // alternative names / German
  definition: string;     // supports $inline$ LaTeX
  category: string;
}

export const GLOSSARY_ENTRIES: GlossaryEntry[] = [
  // ── Basics ─────────────────────────────────────────────
  { term: 'Descriptive Statistics', aka: 'Deskriptive Statistik', definition: 'Methods that summarize and describe the main features of a dataset (mean, median, std. dev., etc.) without drawing conclusions about a larger population.', category: 'Basics' },
  { term: 'Inferential Statistics', aka: 'Inferenzstatistik, schließende Statistik', definition: 'Methods that use sample data to make generalizations or predictions about a population (hypothesis tests, confidence intervals, regression).', category: 'Basics' },
  { term: 'Population', aka: 'Grundgesamtheit', definition: 'The entire set of individuals or observations of interest. In finance: all trading days, all stocks in an index, etc.', category: 'Basics' },
  { term: 'Sample', aka: 'Stichprobe', definition: 'A subset of the population that is actually observed and analyzed. Statistical tests infer population parameters from sample statistics.', category: 'Basics' },
  { term: 'Parameter', definition: 'A fixed (usually unknown) value that describes a population, e.g. the true mean $\\mu$ or true standard deviation $\\sigma$.', category: 'Basics' },
  { term: 'Statistic', aka: 'Kennzahl', definition: 'A value computed from sample data to estimate a parameter, e.g. the sample mean $\\bar{x}$ estimates $\\mu$.', category: 'Basics' },
  { term: 'Variable', aka: 'Merkmal', definition: 'A measured characteristic that can take different values across observations (e.g. closing price, daily return, sector code).', category: 'Basics' },
  { term: 'Observation', aka: 'Beobachtung', definition: 'A single data point or row in a dataset. For time-series data, one observation typically corresponds to one trading day.', category: 'Basics' },

  // ── Scale Levels ───────────────────────────────────────
  { term: 'Nominal Scale', aka: 'Nominalskala', definition: 'Categories with no inherent order (e.g. sector: Tech, Healthcare, Energy). Only equality comparisons are meaningful.', category: 'Scale Levels' },
  { term: 'Ordinal Scale', aka: 'Ordinalskala', definition: 'Categories with a meaningful order but unknown distance between levels (e.g. credit rating: AAA > AA > A). Ranks are valid, arithmetic is not.', category: 'Scale Levels' },
  { term: 'Interval Scale', aka: 'Intervallskala', definition: 'Numeric scale with equal intervals but no true zero (e.g. temperature in °C). Addition/subtraction meaningful, ratios are not.', category: 'Scale Levels' },
  { term: 'Ratio Scale', aka: 'Verhältnisskala', definition: 'Numeric scale with equal intervals AND a true zero (e.g. price, volume, absolute return). All arithmetic operations are valid.', category: 'Scale Levels' },

  // ── Distribution Shape ─────────────────────────────────
  { term: 'Normal Distribution', aka: 'Normalverteilung, Gauss-Verteilung', definition: 'A symmetric, bell-shaped probability distribution defined by mean $\\mu$ and standard deviation $\\sigma$. Many statistical tests assume normality.', category: 'Distribution' },
  { term: 'Skewness', aka: 'Schiefe', definition: 'Measures asymmetry of a distribution. Skewness $= 0$: symmetric. $> 0$: right-skewed (long right tail). $< 0$: left-skewed (long left tail). Financial returns are often negatively skewed.', category: 'Distribution' },
  { term: 'Kurtosis', aka: 'Wölbung, Exzess-Kurtosis', definition: 'Measures tail heaviness relative to a normal distribution. Excess kurtosis $> 0$ (leptokurtic): fat tails, more extreme events. $< 0$ (platykurtic): thin tails. Financial returns are typically leptokurtic.', category: 'Distribution' },
  { term: 'Leptokurtic', definition: 'A distribution with positive excess kurtosis — fatter tails and a sharper peak than a normal distribution. Most financial return series are leptokurtic.', category: 'Distribution' },
  { term: 'Platykurtic', definition: 'A distribution with negative excess kurtosis — thinner tails and a flatter peak than a normal distribution.', category: 'Distribution' },
  { term: 'Mesokurtic', definition: 'A distribution with zero excess kurtosis — same tail weight as a normal distribution.', category: 'Distribution' },
  { term: 'Bimodal', definition: 'A distribution with two distinct peaks (modes). Can indicate two subpopulations in the data (e.g. bull and bear market regimes).', category: 'Distribution' },
  { term: 'Heavy Tails', aka: 'Fat Tails, dicke Ränder', definition: 'A distribution where extreme values occur more frequently than predicted by a normal distribution. Critical for financial risk management.', category: 'Distribution' },

  // ── Central Tendency & Spread ──────────────────────────
  { term: 'Mean', aka: 'Mittelwert, Durchschnitt', definition: 'The arithmetic average: $\\bar{x} = \\frac{\\sum x_i}{n}$. Sensitive to outliers. The most common measure of central tendency.', category: 'Central Tendency' },
  { term: 'Median', aka: 'Zentralwert', definition: 'The middle value when data is sorted. More robust to outliers than the mean. If mean $\\neq$ median, the distribution is skewed.', category: 'Central Tendency' },
  { term: 'Mode', aka: 'Modalwert', definition: 'The most frequently occurring value. Can be undefined for continuous data. A distribution can be unimodal, bimodal, or multimodal.', category: 'Central Tendency' },
  { term: 'Standard Deviation', aka: 'Standardabweichung, $\\sigma$ / $s$', definition: 'The average distance of values from the mean: $s = \\sqrt{\\frac{\\sum(x_i - \\bar{x})^2}{n-1}}$. In finance, standard deviation equals volatility.', category: 'Spread' },
  { term: 'Variance', aka: 'Varianz, $\\sigma^2$ / $s^2$', definition: 'The square of the standard deviation: $s^2 = \\frac{\\sum(x_i - \\bar{x})^2}{n-1}$. Used in portfolio theory for covariance matrices.', category: 'Spread' },
  { term: 'Range', aka: 'Spannweite', definition: 'Max − Min. The simplest measure of spread but highly sensitive to outliers.', category: 'Spread' },
  { term: 'Interquartile Range (IQR)', aka: 'Interquartilsabstand', definition: '$IQR = Q_3 - Q_1$. The range of the middle 50% of data. Outlier boundary: $Q_1 - 1.5 \\times IQR$ to $Q_3 + 1.5 \\times IQR$.', category: 'Spread' },
  { term: 'Coefficient of Variation (CV)', aka: 'Variationskoeffizient', definition: '$CV = s / \\bar{x}$. A dimensionless measure of relative variability. Useful for comparing spread across variables with different units.', category: 'Spread' },
  { term: 'Standard Error (SE)', aka: 'Standardfehler', definition: '$SE = s / \\sqrt{n}$. Measures precision of the sample mean as an estimate of the population mean. Decreases with larger $n$.', category: 'Spread' },

  // ── Hypothesis Testing ─────────────────────────────────
  { term: 'Null Hypothesis ($H_0$)', aka: 'Nullhypothese', definition: 'The default assumption that there is no effect, no difference, or no association. Statistical tests try to reject $H_0$.', category: 'Hypothesis Testing' },
  { term: 'Alternative Hypothesis ($H_1$)', aka: 'Alternativhypothese', definition: 'The hypothesis that there IS an effect, difference, or association. Accepted when $H_0$ is rejected.', category: 'Hypothesis Testing' },
  { term: 'p-Value', aka: 'Signifikanzwert', definition: 'The probability of observing a result this extreme (or more) if $H_0$ is true. $p < 0.05$: conventionally "significant." $p < 0.01$: "highly significant."', category: 'Hypothesis Testing' },
  { term: 'Significance Level ($\\alpha$)', aka: 'Signifikanzniveau', definition: 'The threshold for rejecting $H_0$, typically $\\alpha = 0.05$ (5%). If $p < \\alpha$, the result is "statistically significant."', category: 'Hypothesis Testing' },
  { term: 'Type I Error', aka: 'Fehler 1. Art, $\\alpha$-Fehler', definition: 'Rejecting $H_0$ when it is actually true (false positive). Probability = $\\alpha$. Controlled by choosing a stricter significance level.', category: 'Hypothesis Testing' },
  { term: 'Type II Error', aka: 'Fehler 2. Art, $\\beta$-Fehler', definition: 'Failing to reject $H_0$ when it is actually false (false negative). Probability = $\\beta$. Reduced by increasing sample size.', category: 'Hypothesis Testing' },
  { term: 'Statistical Power', aka: 'Teststärke, $1 - \\beta$', definition: 'The probability of correctly rejecting a false $H_0$. Power increases with larger $n$, larger effect size, and higher $\\alpha$.', category: 'Hypothesis Testing' },
  { term: 'Confidence Interval (CI)', aka: 'Konfidenzintervall, Vertrauensintervall', definition: 'A range of values that is likely to contain the true population parameter. A 95% CI means: if we repeated the study many times, 95% of CIs would contain the true value.', category: 'Hypothesis Testing' },
  { term: 'Degrees of Freedom (df)', aka: 'Freiheitsgrade', definition: 'The number of independent values free to vary when computing a statistic. Affects the shape of $t$, $F$, and $\\chi^2$ distributions. E.g. for a sample of $n$: $df = n - 1$.', category: 'Hypothesis Testing' },
  { term: 'Effect Size', aka: 'Effektstärke', definition: 'A standardized measure of the magnitude of an effect, independent of sample size. Examples: Cohen\'s $d$, $R^2$, $\\eta^2$, Cramér\'s $V$. Small/medium/large benchmarks depend on the metric.', category: 'Hypothesis Testing' },
  { term: 'Cohen\'s d', definition: 'Standardized mean difference: $d = |\\bar{x}_1 - \\bar{x}_2| / s$. 0.2 = small, 0.5 = medium, 0.8 = large. Tells you HOW BIG an effect is, not just whether it exists.', category: 'Hypothesis Testing' },
  { term: 'Two-Tailed Test', aka: 'Zweiseitiger Test', definition: 'Tests for deviations in both directions ($H_1: \\mu \\neq \\mu_0$). More conservative than a one-tailed test. Default in most analyses.', category: 'Hypothesis Testing' },
  { term: 'One-Tailed Test', aka: 'Einseitiger Test', definition: 'Tests for deviation in one specific direction only ($H_1: \\mu > \\mu_0$ or $\\mu < \\mu_0$). More powerful but only valid if the direction is pre-specified.', category: 'Hypothesis Testing' },

  // ── Correlation & Regression ───────────────────────────
  { term: 'Correlation', aka: 'Korrelation', definition: 'A measure of the strength and direction of the relationship between two variables. Range: $-1$ (perfect negative) to $+1$ (perfect positive). 0 = no linear relationship.', category: 'Correlation' },
  { term: 'Pearson Correlation ($r$)', aka: 'Produkt-Moment-Korrelation', definition: 'Measures the strength of the LINEAR relationship between two continuous variables. Assumes normality and interval/ratio scale.', category: 'Correlation' },
  { term: 'Spearman Correlation ($\\rho$)', aka: 'Rangkorrelation nach Spearman', definition: 'Rank-based correlation measuring MONOTONIC association. Robust to outliers, works with ordinal data. Detects non-linear but monotonic relationships.', category: 'Correlation' },
  { term: 'Kendall Correlation ($\\tau$)', aka: 'Rangkorrelation nach Kendall', definition: 'Rank correlation based on concordant/discordant pairs. Best for small samples or data with many ties. Values are typically smaller than Pearson/Spearman.', category: 'Correlation' },
  { term: 'Partial Correlation', aka: 'Partielle Korrelation', definition: 'The correlation between two variables after removing the effect of one or more control variables. Reveals whether a relationship is genuine or confounded.', category: 'Correlation' },
  { term: 'Zero-Order Correlation', definition: 'The standard bivariate correlation without controlling for any other variables. Compare with partial correlation to detect confounding.', category: 'Correlation' },
  { term: 'Cross-Correlation', aka: 'Kreuzkorrelation', definition: 'Correlation between two time series at different time lags. Reveals lead-lag relationships (e.g. does variable A predict variable B?).', category: 'Correlation' },
  { term: 'Autocorrelation', aka: 'Autokorrelation', definition: 'Correlation of a time series with its own past values. Positive autocorrelation = momentum, negative = mean reversion. Violated independence assumption in many tests.', category: 'Correlation' },
  { term: 'Covariance', aka: 'Kovarianz', definition: 'Measures how two variables move together: $\\text{Cov}(X,Y) = \\frac{\\sum(x_i - \\bar{x})(y_i - \\bar{y})}{n-1}$. Unlike correlation, covariance is not standardized (depends on units).', category: 'Correlation' },
  { term: 'Regression', aka: 'Regressionsanalyse', definition: 'Models a dependent variable (Y) as a function of one or more independent variables (X). OLS regression minimizes squared residuals: $Y = \\beta_0 + \\beta_1 X + \\varepsilon$.', category: 'Regression' },
  { term: '$R^2$ (R-Squared)', aka: 'Bestimmtheitsmaß', definition: 'Proportion of variance in Y explained by the model. Range: 0 (no fit) to 1 (perfect fit). $R^2 = 0.6$ means the model explains 60% of Y\'s variance.', category: 'Regression' },
  { term: 'Adjusted $R^2$', aka: 'Korrigiertes $R^2$', definition: '$R^2$ penalized for the number of predictors. Use adjusted $R^2$ to compare models with different numbers of predictors (prevents overfitting bias).', category: 'Regression' },
  { term: 'Residual', aka: 'Residuum', definition: 'The difference between an observed value and the model prediction: $e_i = y_i - \\hat{y}_i$. Good models produce residuals that look like random noise.', category: 'Regression' },
  { term: 'Multicollinearity', aka: 'Multikollinearität', definition: 'When two or more predictors are highly correlated with each other, making individual coefficient estimates unstable. Check with pairwise correlations or VIF.', category: 'Regression' },
  { term: 'Homoscedasticity', aka: 'Homoskedastizität', definition: 'The assumption that residual variance is constant across all values of the predictor. Violated if a residual plot shows a funnel shape (heteroscedasticity).', category: 'Regression' },
  { term: 'Heteroscedasticity', aka: 'Heteroskedastizität', definition: 'Non-constant residual variance — the spread of residuals changes across predictor values. Common in financial data. Fixes: weighted LS, robust standard errors.', category: 'Regression' },

  // ── Parametric vs. Nonparametric ───────────────────────
  { term: 'Parametric Test', aka: 'Parametrischer Test', definition: 'A test that assumes a specific distribution (usually normal) for the data. Examples: t-test, ANOVA, Pearson correlation. More powerful when assumptions are met.', category: 'Test Types' },
  { term: 'Nonparametric Test', aka: 'Nichtparametrischer Test, verteilungsfrei', definition: 'A test that makes no assumptions about the data distribution. Works on ranks instead of raw values. Examples: Mann-Whitney U, Kruskal-Wallis H, Spearman $\\rho$.', category: 'Test Types' },
  { term: 't-Test', definition: 'Compares means using the $t$-distribution. Variants: one-sample (mean vs. value), independent (two groups), paired (same group, two conditions). Assumes approximate normality.', category: 'Test Types' },
  { term: 'ANOVA', aka: 'Analysis of Variance, Varianzanalyse', definition: 'Compares means of 3+ groups using the $F$-statistic. Tests whether at least one group mean differs. Post-hoc tests identify which groups differ.', category: 'Test Types' },
  { term: 'Mann-Whitney U Test', aka: 'Wilcoxon-Rangsummentest', definition: 'Nonparametric alternative to the independent t-test. Compares ranks of two groups. Use when data is ordinal, non-normal, or has outliers.', category: 'Test Types' },
  { term: 'Kruskal-Wallis H Test', definition: 'Nonparametric alternative to one-way ANOVA. Compares ranks of 3+ groups. Use when ANOVA assumptions are violated.', category: 'Test Types' },
  { term: 'Chi-Square Test ($\\chi^2$)', aka: 'Chi-Quadrat-Test', definition: 'Tests whether two categorical variables are independent. Compares observed vs. expected frequencies: $\\chi^2 = \\sum (O - E)^2 / E$.', category: 'Test Types' },
  { term: 'Fisher\'s Exact Test', aka: 'Exakter Test nach Fisher', definition: 'Alternative to $\\chi^2$ for small samples or sparse tables (expected frequency $< 5$). Computes exact $p$-values.', category: 'Test Types' },
  { term: 'Levene\'s Test', aka: 'Levene-Test', definition: 'Tests equality of variances (homogeneity). $p < 0.05$: variances differ → use Welch\'s test. Used automatically before t-tests and ANOVA.', category: 'Test Types' },
  { term: 'Bonferroni Correction', aka: 'Bonferroni-Korrektur', definition: 'Adjusts p-values for multiple comparisons: $p_{adj} = p \\times k$ (number of tests). Conservative but protects against false positives.', category: 'Test Types' },
  { term: 'Post-Hoc Test', aka: 'Post-Hoc-Vergleich', definition: 'Pairwise comparison after a significant ANOVA/Kruskal-Wallis to identify WHICH groups differ. Examples: Bonferroni, Tukey HSD, Dunn\'s test.', category: 'Test Types' },

  // ── Data Analysis Scope ────────────────────────────────
  { term: 'Univariate', aka: 'Univariat', definition: 'Analysis involving a single variable at a time. Examples: mean, histogram, one-sample t-test. Answers: "What does this variable look like?"', category: 'Analysis Scope' },
  { term: 'Bivariate', aka: 'Bivariat', definition: 'Analysis involving exactly two variables. Examples: correlation, scatter plot, independent t-test. Answers: "How are these two variables related?"', category: 'Analysis Scope' },
  { term: 'Multivariate', aka: 'Multivariat', definition: 'Analysis involving three or more variables simultaneously. Examples: multiple regression, partial correlation, PCA. Answers: "How do multiple variables interact?"', category: 'Analysis Scope' },

  // ── Finance-Specific ───────────────────────────────────
  { term: 'Volatility', aka: 'Volatilität', definition: 'The standard deviation of returns, used as the primary risk measure. Annualized: $\\sigma_{ann} = \\sigma_{daily} \\times \\sqrt{252}$. Higher volatility = higher risk.', category: 'Finance' },
  { term: 'Beta ($\\beta$)', definition: 'Measures a stock\'s sensitivity to market movements. $\\beta > 1$: amplifies market moves. $\\beta < 1$: dampens them. $\\beta = 0$: uncorrelated with market.', category: 'Finance' },
  { term: 'Alpha ($\\alpha$)', aka: 'Jensen\'s Alpha', definition: 'The intercept of a CAPM regression — excess return not explained by market exposure. $\\alpha > 0$: outperformance. $\\alpha < 0$: underperformance.', category: 'Finance' },
  { term: 'CAPM', aka: 'Capital Asset Pricing Model', definition: 'Model: $R_i - R_f = \\alpha + \\beta(R_m - R_f) + \\varepsilon$. Decomposes stock return into market risk (beta) and skill (alpha).', category: 'Finance' },
  { term: 'Sharpe Ratio', definition: 'Risk-adjusted return: $(R_p - R_f) / \\sigma_p$. Higher = better. Compares excess return per unit of total risk.', category: 'Finance' },
  { term: 'Diversification', aka: 'Diversifikation', definition: 'Reducing portfolio risk by combining assets with low or negative correlations. The key insight of Modern Portfolio Theory (Markowitz).', category: 'Finance' },
  { term: 'Drawdown', definition: 'The peak-to-trough decline in portfolio value. Maximum drawdown = worst historical loss. Important for tail risk analysis.', category: 'Finance' },
  { term: 'VaR (Value at Risk)', definition: 'The maximum expected loss at a given confidence level (e.g. 95% VaR = $p_5$ of the return distribution). The 5th percentile of returns approximates VaR(95%).', category: 'Finance' },

  // ── Data Handling ──────────────────────────────────────
  { term: 'Missing Value (NA/NaN)', aka: 'Fehlender Wert', definition: 'A value that is not available. Causes: stock not listed yet, holiday, data error. Handling: listwise deletion, pairwise deletion, imputation (forward fill, interpolation).', category: 'Data Handling' },
  { term: 'Outlier', aka: 'Ausreißer', definition: 'An observation that is unusually far from other values. Detection: boxplot (> 1.5×IQR), z-score (> 3). Can be genuine extreme events or data errors.', category: 'Data Handling' },
  { term: 'Robustness', aka: 'Robustheit', definition: 'The degree to which a statistical method is unaffected by outliers or assumption violations. Median is robust; mean is not. Spearman is robust; Pearson is not.', category: 'Data Handling' },
  { term: 'Pairwise Deletion', definition: 'When computing a statistic, uses all available data for each pair of variables (ignoring missing values only for that pair). Different pairs may use different N.', category: 'Data Handling' },
  { term: 'Listwise Deletion', aka: 'Fallweiser Ausschluss', definition: 'Removes any observation (row) that has a missing value in ANY selected variable. Ensures equal N across all analyses but may lose substantial data.', category: 'Data Handling' },
];

/* Unique sorted categories */
const ALL_CATEGORIES = Array.from(new Set(GLOSSARY_ENTRIES.map(e => e.category)));

/* ── Component ────────────────────────────────────────────── */

interface GlossaryProps {
  /** Compact mode: just a button that opens a modal */
  compact?: boolean;
  className?: string;
}

export const StatGlossary: FC<GlossaryProps> = ({ compact, className }) => {
  const [search, setSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  /* Focus search input when modal opens */
  useEffect(() => {
    if (modalOpen && inputRef.current) {
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [modalOpen]);

  /* Close on Escape */
  useEffect(() => {
    if (!modalOpen) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setModalOpen(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [modalOpen]);

  /* Lock scroll */
  useEffect(() => {
    if (!modalOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = prev; };
  }, [modalOpen]);

  const filtered = useMemo(() => {
    let results = GLOSSARY_ENTRIES;
    if (activeCategory) {
      results = results.filter(e => e.category === activeCategory);
    }
    if (search.trim()) {
      const q = search.toLowerCase().trim();
      results = results.filter(e =>
        e.term.toLowerCase().includes(q) ||
        (e.aka?.toLowerCase().includes(q) ?? false) ||
        e.definition.toLowerCase().includes(q) ||
        e.category.toLowerCase().includes(q)
      );
    }
    return results;
  }, [search, activeCategory]);

  const handleCategoryClick = useCallback((cat: string) => {
    setActiveCategory(prev => prev === cat ? null : cat);
  }, []);

  const glossaryContent = (
    <div className={`stat-glossary ${className ?? ''}`}>
      {/* Search bar */}
      <div className="stat-glossary__search-bar">
        <span className="stat-glossary__search-icon" aria-hidden="true" />
        <input
          ref={inputRef}
          className="stat-glossary__search-input"
          type="text"
          placeholder="Search terms… (e.g. kurtosis, nonparametric, bivariat)"
          value={search}
          onChange={e => setSearch(e.target.value)}
          autoComplete="off"
          spellCheck={false}
        />
        {search && (
          <button className="stat-glossary__search-clear" onClick={() => setSearch('')} aria-label="Clear search">✕</button>
        )}
      </div>

      {/* Category chips */}
      <div className="stat-glossary__categories">
        {ALL_CATEGORIES.map(cat => (
          <button
            key={cat}
            className={`stat-glossary__chip ${activeCategory === cat ? 'stat-glossary__chip--active' : ''}`}
            onClick={() => handleCategoryClick(cat)}
          >
            {cat}
          </button>
        ))}
        {activeCategory && (
          <button className="stat-glossary__chip stat-glossary__chip--clear" onClick={() => setActiveCategory(null)}>
            Clear
          </button>
        )}
      </div>

      {/* Results count */}
      <div className="stat-glossary__count">
        {filtered.length} of {GLOSSARY_ENTRIES.length} terms
      </div>

      {/* Entry list */}
      <div className="stat-glossary__list">
        {filtered.map((entry, i) => (
          <div key={i} className="stat-glossary__entry">
            <div className="stat-glossary__entry-header">
              <span className="stat-glossary__term">{entry.term}</span>
              <span className="stat-glossary__category-badge">{entry.category}</span>
            </div>
            {entry.aka && (
              <div className="stat-glossary__aka">Also: {entry.aka}</div>
            )}
            <div className="stat-glossary__definition">
              <MathText text={entry.definition} />
            </div>
          </div>
        ))}
        {filtered.length === 0 && (
          <div className="stat-glossary__empty">
            No terms found for "{search}"{activeCategory ? ` in ${activeCategory}` : ''}.
          </div>
        )}
      </div>
    </div>
  );

  /* Compact mode: button that opens a modal */
  if (compact) {
    return (
      <>
        <button
          className="stat-glossary__trigger"
          onClick={() => setModalOpen(true)}
          title="Glossar — Fachbegriffe nachschlagen"
        >
          Glossar
        </button>
        {modalOpen && createPortal(
          <div className="infotip-modal__backdrop" onClick={() => setModalOpen(false)}>
            <div className="infotip-modal infotip-modal--wide" onClick={e => e.stopPropagation()}>
              <div className="infotip-modal__header">
                <span className="infotip-modal__title">Statistical Glossary</span>
                <button className="infotip-modal__close" onClick={() => setModalOpen(false)} aria-label="Close">✕</button>
              </div>
              <div className="infotip-modal__body infotip-modal__body--glossary">
                {glossaryContent}
              </div>
            </div>
          </div>,
          document.body,
        )}
      </>
    );
  }

  /* Inline mode: render directly */
  return glossaryContent;
};
