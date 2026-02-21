/* ============================================================
   COMPREHENSIVE ANALYSIS HELP CONTENT
   ============================================================
   Every entry provides:
     — What the concept is and how it's calculated
     — Data requirements and assumptions
     — How to use it in this app
     — How to interpret results
   ============================================================ */

export const ANALYSIS_HELP: Record<string, string> = {

  // ══════════════════════════════════════════════════════════
  // METHOD GUIDES — Full analysis method explanations
  // ══════════════════════════════════════════════════════════

  descriptivesGuide: `Descriptive Statistics summarize the central tendency, spread, and shape of a dataset without making inferences about the population.

━━ WHAT YOU GET
Mean, Standard Deviation, Min, Max, Skewness, Kurtosis, Percentiles, and visual summaries (histogram, boxplot) for each selected variable.

━━ DATA REQUIREMENTS
• Scale: Continuous numeric (interval or ratio). Categorical data will produce misleading results.
• Sample size: Any N ≥ 1 works, but N ≥ 30 gives more stable estimates.
• No distributional assumptions required — descriptives are always valid.

━━ HOW TO USE IN THIS APP
1. Select "Descriptives" from Analyze → Descriptive Statistics.
2. Move one or more numeric variables to the Selected list.
3. Click ▶ Run. Results appear in the Output Viewer.
Tip: Select multiple return series to compare side by side.

━━ INTERPRETING RESULTS
• Mean vs. Median: If they differ substantially, the distribution is skewed.
• Large Std. Dev. relative to the mean indicates high variability.
• Skewness ≠ 0 suggests asymmetry (common in financial returns).
• Excess Kurtosis > 0 means fat tails (more extreme values than a normal distribution).

━━ PORTFOLIO CONTEXT
Use descriptives as the first step for any portfolio analysis. Check whether returns are symmetric, how volatile individual assets are, and whether outliers are present before running more advanced tests.

━━ WORKED EXAMPLE
Suppose you have 5 daily returns for AAPL (in %): 0.8, −1.2, 0.5, 2.1, −0.4.

1. Mean: $\\bar{x} = \\frac{0.8 + (-1.2) + 0.5 + 2.1 + (-0.4)}{5} = \\frac{1.8}{5} = 0.36\\%$
2. Deviations from mean: 0.44, −1.56, 0.14, 1.74, −0.76
3. Squared deviations: 0.194, 2.434, 0.020, 3.028, 0.578
4. Variance: $s^2 = \\frac{0.194 + 2.434 + 0.020 + 3.028 + 0.578}{5-1} = \\frac{6.254}{4} = 1.564$
5. Std. Dev.: $s = \\sqrt{1.564} \\approx 1.25\\%$
6. Median: Sort → −1.2, −0.4, 0.5, 0.8, 2.1 → Median = 0.5%

Interpretation: Mean (0.36%) > 0 suggests a slight positive drift. Std. Dev. (1.25%) shows moderate daily volatility. Mean (0.36) < Median (0.5) → slight left skew, consistent with financial returns having occasional large drops.

━━ VARIABLES USED
• $x_i$ — Individual data values (daily returns in %)
• $n$ — Number of observations (here: 5)
• $\\bar{x}$ — Sample mean (arithmetic average)
• $s^2$ — Sample variance (average squared deviation, using $n-1$)
• $s$ — Sample standard deviation ($\\sqrt{s^2}$)
• Median — Middle value when sorted

━━ KEY TAKEAWAYS
• Descriptive statistics require no distributional assumptions — always valid as a first step.
• Mean vs. Median divergence reveals skewness; large Std. Dev. relative to the mean signals high risk.
• Excess kurtosis > 0 means fat tails — extreme events are more likely than a normal distribution predicts.
• Always inspect the histogram and boxplot visually before running any hypothesis tests.
• Financial returns are typically left-skewed and leptokurtic — do not assume normality without checking.`,

  frequenciesGuide: `Frequencies produce frequency tables showing how often each value (or value range) appears, along with summary statistics and histograms.

━━ WHEN TO USE
Use Frequencies when you need to understand the distribution of a variable — how values are distributed, which values are most common, and whether there are unusual patterns.

━━ DATA REQUIREMENTS
• Works with both continuous and categorical data.
• For continuous data, values are binned automatically.
• Any sample size works, but very small N produces sparse tables.

━━ HOW TO USE IN THIS APP
1. Select "Frequencies" from Analyze → Descriptive Statistics.
2. Move one or more variables to the Selected list.
3. Click ▶ Run.
The table shows Frequency, Percent, Valid Percent, and Cumulative Percent for each value/bin.

━━ INTERPRETING RESULTS
• Frequency: Raw count of how often a value appears.
• Percent: Proportion of all observations (including missing).
• Valid Percent: Proportion of non-missing observations.
• Cumulative %: Running total — useful for identifying medians and percentiles visually.
• The histogram visualizes the distribution shape.

━━ PORTFOLIO CONTEXT
Use frequencies to check if returns cluster around certain values, identify return regimes, or verify that a grouping variable has balanced group sizes before running group comparisons.

━━ WORKED EXAMPLE
10 monthly returns for a fund (in %): −3.1, −1.5, −0.2, 0.4, 0.8, 1.1, 1.5, 2.0, 2.8, 5.2.
Binning into 3 ranges:

| Bin           | Frequency | Percent | Cum. % |
|:-------------|:---------:|:-------:|:------:|
| < 0%          |     3     |  30%    |  30%   |
| 0% – 2%       |     4     |  40%    |  70%   |
| > 2%          |     3     |  30%    | 100%   |

Interpretation: 70% of months had returns ≤ 2%. The distribution is roughly symmetric across bins. The single 5.2% return is a potential outlier — investigate whether it was driven by an event (earnings, M&A).

━━ VARIABLES USED
• Bin — Category range for grouping continuous values
• Frequency — Count of observations falling in each bin
• Percent — Proportion of total observations per bin
• Cumulative % — Running total of percentages

━━ KEY TAKEAWAYS
• Frequency tables work for both continuous (binned) and categorical data.
• Cumulative percent lets you answer: "What fraction of returns fell below X%?"
• Uneven bin frequencies can reveal multi-modal distributions or regime behavior.
• Always examine Valid Percent alongside Percent if your data contains missing values.
• Sparse tables (many bins with 0 or 1 observation) indicate too many categories — consider rebinning.`,

  exploreGuide: `Explore provides an in-depth examination of distributions, including descriptive statistics, confidence intervals, normality tests, extreme values, boxplots, and histograms.

━━ WHEN TO USE
Use Explore before running parametric tests (t-tests, ANOVA, regression) to verify that your data meets the required assumptions (normality, no extreme outliers).

━━ DATA REQUIREMENTS
• Scale: Continuous numeric data.
• Sample size: N ≥ 5 for basic summaries, N ≥ 20 for normality tests to have power.

━━ HOW TO USE IN THIS APP
1. Select "Explore" from Analyze → Descriptive Statistics.
2. Move one or more numeric variables to the Selected list.
3. Click ▶ Run.

━━ INTERPRETING RESULTS
• 5% Trimmed Mean: If it differs strongly from the regular Mean, outliers are influencing the mean.
• 95% CI for Mean: If it contains 0 for a return variable, the mean return may not differ from zero.
• Normality tests (K-S, Jarque-Bera, D'Agostino): p < 0.05 means reject normality.
• Boxplot: Dots outside whiskers are potential outliers (> 1.5 × IQR from Q1/Q3).
• Extreme Values table: Shows the 5 lowest values — useful for tail risk analysis.

━━ PORTFOLIO CONTEXT
Always explore your return data before modeling. Financial returns are often non-normal (fat tails, slight skew). If normality is rejected, consider nonparametric tests (Mann-Whitney, Kruskal-Wallis) instead of t-tests and ANOVA.

━━ WORKED EXAMPLE
You want to test whether MSFT mean return ≠ 0 using a one-sample t-test. First, run Explore:

Results for 252 daily returns:
• Mean = 0.05%, Median = 0.08% → close, good sign.
• 5% Trimmed Mean = 0.06% → not much influence from outliers.
• Skewness = −0.32 (S.E. = 0.15) → |−0.32/0.15| = 2.13 > 2 → significant left skew.
• Kurtosis = 4.81 → heavy tails (leptokurtic).
• Jarque-Bera p = 0.001 → reject normality.
• Boxplot shows 3 outliers below −3%.

Decision: Normality is violated. You can still run the t-test (N = 252 is large, CLT applies), but also run a Mann-Whitney U as a robustness check. Report both results.

━━ VARIABLES USED
• Mean, Median, 5% Trimmed Mean — Measures of central tendency
• Skewness (with S.E.) — Asymmetry measure; ratio > 2 indicates significance
• Kurtosis — Tail heaviness relative to normal distribution
• Jarque-Bera p — Joint normality test (skewness + kurtosis)
• Boxplot outliers — Observations > 1.5 × IQR from Q1/Q3

━━ KEY TAKEAWAYS
• Run Explore before any parametric test to verify assumptions (normality, outliers, variance).
• If the 5% Trimmed Mean is far from the regular Mean, outliers are distorting your results.
• Normality rejection is common for financial data — it does not mean you cannot use a t-test if N is large (CLT).
• Always report both the normality test result and the visual inspection (histogram, Q-Q plot).
• When normality is rejected, run the corresponding nonparametric test as a robustness check.`,

  correlationGuide: `Bivariate Correlation measures the strength and direction of the linear (or monotonic) relationship between pairs of variables.

━━ METHODS
• Pearson's $r$: Measures linear association. Assumes interval/ratio scale and approximately normal data.
• Spearman's $\\rho$: Rank-based. Measures monotonic (not just linear) association. Robust to outliers and non-normality.
• Kendall's $\\tau$: Rank-based, counts concordant/discordant pairs. Best for small samples or data with many ties.

━━ DATA REQUIREMENTS
• Scale: Pearson requires interval/ratio. Spearman and Kendall work with ordinal or better.
• Sample size: N ≥ 10 for meaningful results, N ≥ 30 recommended.
• Pearson: both variables should be approximately normally distributed.
• Missing values: Pairwise deletion — each pair uses all available observations.

━━ HOW TO USE IN THIS APP
1. Select "Bivariate" from Analyze → Correlate.
2. Move 2 or more variables to the Selected list.
3. In the Options panel, choose the Method (Pearson / Spearman / Kendall).
4. Click ▶ Run. The output shows a correlation matrix with coefficients and p-values.
You can select variables from different datasets — they will be automatically aligned by date.

━━ INTERPRETING RESULTS
• Coefficient range: $-1$ to $+1$. 0 means no association.
• Sign: Positive = both increase together. Negative = one increases as the other decreases.
• Strength: $|r| < 0.3$ weak, $0.3$–$0.7$ moderate, $> 0.7$ strong.
• Significance: * $p < 0.05$, ** $p < 0.01$. Non-significant correlations may be due to chance.
• The heatmap shows strength visually: darker blue = stronger positive, darker red = stronger negative.

━━ PORTFOLIO CONTEXT
Correlation is fundamental to portfolio construction. Low or negative correlations between assets enable diversification. Use Spearman if returns have outliers or non-normal tails. Compare correlations across market regimes by filtering time periods.

━━ COMMON PITFALLS
• Correlation ≠ causation. Two stocks can be correlated without one driving the other.
• Pearson can underestimate non-linear relationships. If the scatterplot is curved, use Spearman.
• Correlations can change dramatically over different time windows (regime-dependent).

━━ WORKED EXAMPLE
5 weekly returns for AAPL and MSFT (in %):

| Week | AAPL | MSFT |
|:----:|:----:|:----:|
|  1   | 1.2  | 0.9  |
|  2   | −0.8 | −0.5 |
|  3   | 2.0  | 1.8  |
|  4   | −1.5 | −1.0 |
|  5   | 0.6  | 0.3  |

Step 1 — Means: $\\bar{x}_{AAPL} = 0.30\\%$, $\\bar{x}_{MSFT} = 0.30\\%$
Step 2 — Deviations and products:
$(1.2-0.3)(0.9-0.3) = 0.54$
$(-0.8-0.3)(-0.5-0.3) = 0.88$
$(2.0-0.3)(1.8-0.3) = 2.55$
$(-1.5-0.3)(-1.0-0.3) = 2.34$
$(0.6-0.3)(0.3-0.3) = 0.00$

Step 3 — $r = \\frac{\\sum (x_i - \\bar{x})(y_i - \\bar{y})}{\\sqrt{\\sum(x_i - \\bar{x})^2 \\cdot \\sum(y_i - \\bar{y})^2}} = \\frac{6.31}{\\sqrt{8.26 \\cdot 5.06}} \\approx 0.976$

Interpretation: $r = 0.98$ → very strong positive correlation. AAPL and MSFT move almost in lockstep → low diversification benefit when combined in a portfolio.

━━ VARIABLES USED
• $x_i, y_i$ — Paired weekly return observations for AAPL and MSFT
• $\\bar{x}, \\bar{y}$ — Sample means of each variable
• $r$ — Pearson correlation coefficient (range −1 to +1)
• $(x_i - \\bar{x})(y_i - \\bar{y})$ — Cross-deviation products

━━ KEY TAKEAWAYS
• Correlation measures association, never causation — two correlated stocks may both be driven by a third factor.
• Use Pearson for linear relationships, Spearman for monotonic (robust to outliers and non-normality).
• $|r| < 0.3$ is weak, $0.3$–$0.7$ moderate, $> 0.7$ strong — but always check significance (p-value).
• Correlations are unstable across time — a pair correlated at 0.8 in bull markets may drop to 0.3 in crises.
• Low correlation between portfolio assets = diversification benefit. High correlation = concentrated risk.`,

  partialCorrGuide: `Partial Correlation measures the relationship between two variables after removing (controlling for) the effect of one or more other variables.

━━ WHEN TO USE
Use partial correlation when you suspect that the relationship between two variables is confounded by a third variable. For example: "Is the correlation between stock returns still significant after controlling for market returns (beta)?"

━━ CALCULATION
The partial correlation between X and Y (controlling for Z) is:
$$r_{XY \\cdot Z} = \\frac{r_{XY} - r_{XZ} \\cdot r_{YZ}}{\\sqrt{(1 - r_{XZ}^2)(1 - r_{YZ}^2)}}$$

━━ DATA REQUIREMENTS
• Scale: Continuous numeric (all variables).
• Sample size: N ≥ 20 (more control variables = more N required).
• At least 3 variables: 2 to correlate + 1 or more to control for.
• The last variable in the selected list is used as the control variable.

━━ HOW TO USE IN THIS APP
1. Select "Partial" from Analyze → Correlate.
2. Move at least 3 variables to the Selected list.
3. The last selected variable becomes the control variable. All other variables are correlated with each other.
4. Click ▶ Run. The output shows both partial and zero-order (uncontrolled) correlation matrices.

━━ INTERPRETING RESULTS
• Compare partial correlations versus zero-order correlations:
  — If partial ≈ zero-order: the control variable doesn't affect the relationship.
  — If partial < zero-order: part of the correlation was due to the control variable.
  — If partial ≈ 0: the original correlation was entirely spurious (confounded).
• p-values test whether the partial correlation is significantly different from zero.

━━ PORTFOLIO CONTEXT
Essential for factor analysis. Control for market returns (S&P 500) to see if two sector stocks still co-move, or control for interest rates when analyzing bond–equity correlations.

━━ WORKED EXAMPLE
Are AAPL and MSFT still correlated after removing the effect of the overall market (S&P 500)?

Given bivariate (zero-order) correlations:
• $r_{AAPL,MSFT} = 0.82$
• $r_{AAPL,SPX} = 0.90$
• $r_{MSFT,SPX} = 0.88$

Partial correlation formula:
$$r_{AAPL,MSFT \\cdot SPX} = \\frac{r_{AAPL,MSFT} - r_{AAPL,SPX} \\cdot r_{MSFT,SPX}}{\\sqrt{(1 - r_{AAPL,SPX}^2)(1 - r_{MSFT,SPX}^2)}}$$

Plugging in:
$$= \\frac{0.82 - (0.90)(0.88)}{\\sqrt{(1 - 0.81)(1 - 0.7744)}} = \\frac{0.82 - 0.792}{\\sqrt{0.19 \\times 0.2256}} = \\frac{0.028}{\\sqrt{0.04286}} = \\frac{0.028}{0.207} \\approx 0.135$$

Interpretation: The zero-order correlation was $r = 0.82$ (strong), but after controlling for the S&P 500, the partial correlation drops to $r = 0.14$ (weak). This means most of the apparent AAPL–MSFT co-movement is driven by both stocks following the overall market, not by a direct relationship between them. Diversification within tech is less effective than it seemed!

━━ VARIABLES USED
• $r_{XY}$ — Zero-order (bivariate) correlation between X and Y
• $r_{XZ}, r_{YZ}$ — Correlations of X and Y with the control variable Z
• $r_{XY \\cdot Z}$ — Partial correlation of X and Y, controlling for Z
• X = AAPL returns, Y = MSFT returns, Z = S&P 500 (market)

━━ KEY TAKEAWAYS
• Partial correlation isolates the "direct" relationship after removing confounding from control variables.
• If partial ≈ zero-order: the control variable does not explain the relationship.
• If partial ≪ zero-order: most of the original correlation was driven by the control variable (spurious).
• In finance, always control for the market index to see if two stocks have a genuine relationship beyond shared beta.
• The last selected variable in the app becomes the control variable — selection order matters.`,

  regressionGuide: `Linear Regression (OLS) models the relationship between a dependent variable (Y) and one or more independent variables ($X_1, X_2, \\ldots$) as a linear equation.

━━ THE MODEL
$$Y = \\beta_0 + \\beta_1 X_1 + \\beta_2 X_2 + \\ldots + \\varepsilon$$
where $\\beta_0$ = intercept, $\\beta_i$ = coefficients, $\\varepsilon$ = error term.
OLS minimizes the sum of squared residuals: $\\min \\sum (y_i - \\hat{y}_i)^2$.

━━ DATA REQUIREMENTS
• Scale: All variables must be continuous numeric (interval/ratio).
• Sample size: Minimum N ≥ k + 2 (k = number of predictors). Rule of thumb: N ≥ 15 per predictor.
• Assumptions: Linear relationship, independence of errors, homoscedasticity (constant variance), normally distributed residuals, no multicollinearity.
• First selected variable = Dependent (Y). All remaining = Independent (X).

━━ HOW TO USE IN THIS APP
1. Select "Linear" from Analyze → Regression.
2. Select variables: the first variable is the dependent (Y). The rest are predictors (X).
3. Click ▶ Run. The output includes Model Summary, ANOVA table, Coefficients, and Residual plot.
Tip: You can use variables from multiple datasets — they're merged by date automatically.

━━ INTERPRETING RESULTS
Model Summary:
• $R^2$ = proportion of variance explained (0–1). Higher is better.
• Adjusted $R^2$ penalizes for too many predictors.
• Durbin-Watson near 2 = no autocorrelation in residuals (important for time series).

ANOVA:
• F-test: Tests if the overall model is significant. p < 0.05 → the model explains more than chance.

Coefficients:
• B: Predicted change in Y for a 1-unit change in X (holding others constant).
• Beta ($\\beta$): Standardized coefficient — compare predictor importance regardless of scale.
• $t$ and Sig.: $p < 0.05$ → the predictor is statistically significant.
• 95% CI: If it contains 0, the predictor may not be reliably different from zero.

Residual Plot:
• Should show random scatter. Patterns (funnel, curve) indicate violated assumptions.

━━ PORTFOLIO CONTEXT
Use for factor models (CAPM: Return ~ Market), risk attribution (Return ~ Factors), and forecasting. The intercept ($\\alpha$) in a CAPM regression represents Jensen's Alpha.

━━ COMMON PITFALLS
• Multicollinearity: Highly correlated predictors inflate standard errors. Check pairwise correlations first.
• Autocorrelation: Time-series data often violates independence. Check Durbin-Watson.
• Overfitting: Too many predictors with small N leads to misleading $R^2$. Use Adjusted $R^2$.

━━ WORKED EXAMPLE
CAPM Regression: Is AAPL's return explained by the market (S&P 500)?

Model: $R_{AAPL} = \\alpha + \\beta \\cdot R_{SPX} + \\varepsilon$

Using 252 daily returns, the app produces:

| Metric          | Value   |
|:----------------|--------:|
| $\\alpha$ (Intercept) | 0.03%   |
| $\\beta$ (Market)     | 1.18    |
| $R^2$           | 0.72    |
| Adj. $R^2$      | 0.72    |
| F               | 642.8   |
| p (Model)       | < 0.001 |
| Durbin-Watson   | 2.04    |

Interpretation:
• $\\beta = 1.18$: AAPL amplifies market moves by 18%. A 1% rise in SPX predicts a 1.18% rise in AAPL.
• $\\alpha = 0.03\\%$/day: Small positive alpha, but check if $p < 0.05$ — if not, alpha is not significantly different from zero.
• $R^2 = 0.72$: The market explains 72% of AAPL's daily return variance. The remaining 28% is idiosyncratic (company-specific).
• Durbin-Watson ≈ 2: No autocorrelation in residuals — model assumptions look OK.
• Check the residual plot for patterns. If residuals funnel out → heteroscedasticity.

━━ VARIABLES USED
• $R_{AAPL}$ — Dependent variable (AAPL daily returns)
• $R_{SPX}$ — Independent variable (S&P 500 daily returns)
• $\\alpha$ — Intercept (Jensen's Alpha) — excess return not explained by market
• $\\beta$ — Slope coefficient — sensitivity to market movements
• $R^2$ — Proportion of variance explained by the model
• Durbin-Watson — Autocorrelation diagnostic for residuals (ideal ≈ 2)

━━ KEY TAKEAWAYS
• $R^2$ tells you how much variance the model explains — but high $R^2$ alone does not mean a good model (check residuals).
• Always check Durbin-Watson for time-series data: values far from 2 indicate autocorrelated residuals.
• Multicollinearity between predictors inflates standard errors — check pairwise correlations before adding multiple X variables.
• In CAPM: $\\beta > 1$ amplifies market moves, $\\beta < 1$ dampens them, $\\alpha > 0$ suggests outperformance.
• Use Adjusted $R^2$ (not $R^2$) when comparing models with different numbers of predictors.`,

  oneSampleTGuide: `The One-Sample T-Test tests whether the mean of a single variable differs significantly from a hypothesized value ($\\mu_0$).

━━ HYPOTHESES
$H_0$: $\\mu = \\mu_0$ (the population mean equals the test value)
$H_1$: $\\mu \\neq \\mu_0$ (the population mean differs from the test value)

━━ CALCULATION
$$t = \\frac{\\bar{x} - \\mu_0}{s \, / \, \\sqrt{n}}$$
• $\\bar{x}$ = sample mean, $\\mu_0$ = test value, $s$ = sample standard deviation, $n$ = sample size
• $df = n - 1$
• p-value from the $t$-distribution (two-tailed)

━━ DATA REQUIREMENTS
• Scale: Continuous numeric (interval or ratio). Do NOT use with categorical data.
• Sample size: Minimum 2 observations. N ≥ 30 recommended for reliable results (Central Limit Theorem makes normality assumption less critical).
• Assumption: Data approximately normally distributed (less important for large N).
• Missing values are automatically excluded.

━━ HOW TO USE IN THIS APP
1. Select "One-Sample T" from Analyze → Compare Means.
2. Move one or more numeric variables to the Selected list.
3. In the Options panel, set the Test Value ($\\mu_0$). Default is 0.
4. Optionally change the Confidence Level (90%, 95%, 99%).
5. Click ▶ Run.

━━ INTERPRETING RESULTS
• One-Sample Statistics: N, Mean, Std. Deviation, Std. Error Mean.
• One-Sample Test:
  — $t$: Larger $|t|$ = stronger evidence against $H_0$.
  — Sig. (2-tailed): $p < 0.05$ → mean is significantly different from $\\mu_0$.
  — Mean Difference: How far the sample mean deviates from $\\mu_0$.
  — CI: If it doesn't contain 0, the result is significant.
  — Cohen's $d$: Effect size. 0.2 = small, 0.5 = medium, 0.8 = large.

━━ PORTFOLIO EXAMPLE
"Is AAPL's mean daily return significantly different from 0?"
→ Select AAPL returns, set $\\mu_0 = 0$, run. If $p < 0.05$ & mean > 0 → significant positive drift.

━━ COMMON PITFALLS
• Large N makes even tiny differences significant — always check Cohen's $d$.
• Heavily skewed data? Use a nonparametric alternative instead.
• Does NOT compare two groups — use Independent T or Paired T for that.

━━ WORKED EXAMPLE
Is AAPL's mean daily return significantly different from 0?

6 daily returns (in %): 0.5, −0.3, 0.8, 1.2, −0.1, 0.4
$\\bar{x} = 0.417\\%$, $s = 0.536\\%$, $n = 6$, $\\mu_0 = 0$

$$t = \\frac{\\bar{x} - \\mu_0}{s / \\sqrt{n}} = \\frac{0.417 - 0}{0.536 / \\sqrt{6}} = \\frac{0.417}{0.219} = 1.905$$

$df = 6 - 1 = 5$. For a two-tailed test at $\\alpha = 0.05$, the critical $t = 2.571$.
Since $|1.905| < 2.571$ → $p > 0.05$ → fail to reject $H_0$.

Cohen's $d = 0.417 / 0.536 = 0.78$ → medium-to-large effect.

Interpretation: Although the effect size is medium-large (d = 0.78), the sample is too small (N = 6) for statistical significance. With 252 trading days, the same mean would likely be significant. This illustrates why both p-value AND effect size matter — N drives significance, d measures practical importance.

━━ VARIABLES USED
• $\\bar{x}$ — Sample mean of daily returns (0.417%)
• $\\mu_0$ — Hypothesized test value (0)
• $s$ — Sample standard deviation (0.536%)
• $n$ — Number of observations (6)
• $t$ — Test statistic (1.905)
• $df$ — Degrees of freedom ($n - 1 = 5$)
• Cohen's $d$ — Effect size ($\\bar{x} / s = 0.78$)

━━ KEY TAKEAWAYS
• The one-sample t-test answers: "Is the population mean different from a specific value?"
• Always report both the p-value and effect size (Cohen's d) — significance depends on sample size, importance depends on effect size.
• Cohen's d benchmarks: 0.2 = small, 0.5 = medium, 0.8 = large.
• With large N (e.g., 252 trading days), even tiny deviations from $\\mu_0$ become "significant" — check if the difference is practically meaningful.
• If data is heavily skewed, consider the Wilcoxon signed-rank test as a nonparametric alternative.`,

  independentTGuide: `The Independent-Samples T-Test compares the means of two independent groups to determine whether they differ significantly.

━━ HYPOTHESES
$H_0$: $\\mu_1 = \\mu_2$ (no difference between group means)
$H_1$: $\\mu_1 \\neq \\mu_2$ (group means differ)

━━ CALCULATION
Pooled (equal var.): $t = \\dfrac{\\bar{x}_1 - \\bar{x}_2}{s_p \\cdot \\sqrt{1/n_1 + 1/n_2}}$
Welch (unequal var.): $t = \\dfrac{\\bar{x}_1 - \\bar{x}_2}{\\sqrt{s_1^2/n_1 + s_2^2/n_2}}$
Levene's test determines which formula to use.

━━ DATA REQUIREMENTS
• You need exactly 2 variables: 1st = test variable (continuous), 2nd = grouping variable (two distinct numeric values defining the groups).
• Sample size: Each group needs N ≥ 2. N ≥ 20 per group recommended.
• Assumptions: Both groups should be approximately normally distributed. If Levene's test is significant (p < 0.05), use the "Equal variances not assumed" (Welch) row.

━━ HOW TO USE IN THIS APP
1. Select "Independent T" from Analyze → Compare Means.
2. First variable = what you're measuring (e.g., returns).
3. Second variable = group indicator (e.g., a column with values 0 and 1, or sector codes).
4. The two most common unique values are automatically used as groups.
5. Click ▶ Run.

━━ INTERPRETING RESULTS
• Group Statistics: N, Mean, Std. Dev., S.E. Mean for each group.
• Levene's Test: If p < 0.05 → variances are unequal → read the Welch row.
• Independent Samples Test:
  — t, df, Sig.: The test results under both variance assumptions.
  — Mean Difference and CI: Direction and magnitude of the difference.
  — Cohen's $d$: Effect size. 0.2 = small, 0.5 = medium, 0.8 = large.

━━ PORTFOLIO EXAMPLE
"Do bull-market months have different returns than bear-market months?"
→ Create a variable coded 1 = bull, 0 = bear. Put returns first, regime variable second.

━━ COMMON PITFALLS
• If groups are very unequal in size, Welch's test is more reliable.
• If data is heavily non-normal, use Mann-Whitney U instead (nonparametric alternative).
• The grouping variable must be numeric in this app.

━━ WORKED EXAMPLE
Do bull-market months have different returns than bear-market months?

Group 1 (Bull, code=1): 2.1%, 1.5%, 3.0%, 0.8% → $\\bar{x}_1 = 1.85\\%$, $s_1 = 0.93\\%$
Group 0 (Bear, code=0): −1.2%, −2.5%, −0.3%, −1.8% → $\\bar{x}_0 = -1.45\\%$, $s_0 = 0.93\\%$

Levene's Test: $p = 0.98$ → variances are equal → use pooled test.

Pooled $s_p = \\sqrt{\\frac{(4-1)(0.93)^2 + (4-1)(0.93)^2}{4+4-2}} = 0.93\\%$

$$t = \\frac{1.85 - (-1.45)}{0.93 \\cdot \\sqrt{1/4 + 1/4}} = \\frac{3.30}{0.658} = 5.015$$

$df = 6$, critical $t_{0.05} = 2.447$. Since $5.015 > 2.447$ → $p < 0.05$ → significant!

Cohen's $d = 3.30 / 0.93 = 3.55$ → very large effect.

Interpretation: Bull months have significantly higher returns than bear months (obvious!). The example shows the mechanics. In practice, you'd test more nuanced groupings — e.g., "Do months following Fed rate hikes differ from other months?"

━━ VARIABLES USED
• $\\bar{x}_1, \\bar{x}_0$ — Group means (Bull = 1.85%, Bear = −1.45%)
• $s_1, s_0$ — Group standard deviations (both 0.93%)
• $n_1, n_0$ — Group sample sizes (both 4)
• $s_p$ — Pooled standard deviation (when variances are equal)
• $t$ — Test statistic (5.015)
• $df$ — Degrees of freedom ($n_1 + n_2 - 2 = 6$)
• Cohen's $d$ — Effect size (3.55 — very large)

━━ KEY TAKEAWAYS
• Always check Levene's test first: if $p < 0.05$, use the Welch (unequal variances) row instead of the pooled row.
• Cohen's d > 0.8 is "large" — a d of 3.55 indicates an enormous practical difference.
• The grouping variable must have exactly 2 distinct numeric values (e.g., 0/1).
• For heavily non-normal data or small samples, use the Mann-Whitney U test instead.
• Unequal group sizes are handled correctly by Welch's test, but balanced groups give more statistical power.`,

  pairedTGuide: `The Paired-Samples T-Test compares means from the same group at two different times, or under two different conditions.

━━ HYPOTHESES
$H_0$: $\\mu_{\\text{diff}} = 0$ (mean difference between paired observations is zero)
$H_1$: $\\mu_{\\text{diff}} \\neq 0$ (there is a systematic difference)

━━ CALCULATION
$d_i = x_{1i} - x_{2i}$ for each pair
$$t = \\frac{\\bar{d}}{s_d \, / \, \\sqrt{n}}$$
where $\\bar{d}$ = mean of differences, $s_d$ = std. dev. of differences, $n$ = number of pairs.

━━ DATA REQUIREMENTS
• You need at least 2 variables that form a pair (e.g., pre/post, model A/model B).
• Variables are paired in selection order: (1st, 2nd), (3rd, 4th), etc.
• Scale: Continuous numeric.
• Assumption: The differences should be approximately normally distributed.
• Observations must be matched (same entity measured twice).

━━ HOW TO USE IN THIS APP
1. Select "Paired Samples" from Analyze → Compare Means.
2. Move variables in pairs: first variable = measure 1, second = measure 2.
   For multiple pairs, add more: (3rd, 4th) becomes pair 2, etc.
3. Click ▶ Run.

━━ INTERPRETING RESULTS
• Paired Samples Statistics: Mean, N, Std. Deviation for each variable in the pair.
• Paired Samples Correlations: How strongly the two measures correlate (high r = highly paired).
• Paired Samples Test:
  — Mean difference, Std. Dev. of differences, S.E. Mean.
  — t, df, Sig. (2-tailed): p < 0.05 → significant systematic difference.
  — CI: Confidence interval for the mean difference.
  — Cohen's $d$: Effect size of the difference.

━━ PORTFOLIO EXAMPLE
"Did portfolio returns change significantly after rebalancing?"
→ Variable 1: returns before rebalancing, Variable 2: returns after rebalancing.
Or: "Are adjusted close and close prices systematically different?"

━━ COMMON PITFALLS
• Variable order matters! Pair 1 = (1st selected, 2nd selected).
• Odd number of variables: the last one is unpaired and ignored.
• Not suitable for independent groups — use Independent T for separate samples.

━━ WORKED EXAMPLE
Did a portfolio's risk change after adding international stocks?

| Month | Vol. Before | Vol. After | Diff ($d_i$) |
|:-----:|:----------:|:---------:|:-------:|
|  Jan  |   14.2%    |   12.1%   |  −2.1   |
|  Feb  |   13.8%    |   11.5%   |  −2.3   |
|  Mar  |   15.1%    |   14.0%   |  −1.1   |
|  Apr  |   12.9%    |   11.8%   |  −1.1   |
|  May  |   16.0%    |   13.5%   |  −2.5   |

$\\bar{d} = -1.82\\%$, $s_d = 0.635\\%$, $n = 5$

$$t = \\frac{-1.82}{0.635 / \\sqrt{5}} = \\frac{-1.82}{0.284} = -6.41$$

$df = 4$, critical $t_{0.05} = 2.776$. Since $|{-6.41}| > 2.776$ → $p < 0.05$.
Cohen's $d = 1.82 / 0.635 = 2.87$ → very large effect.

Interpretation: The portfolio volatility dropped by an average of 1.82 percentage points after adding international stocks. This reduction is statistically significant and practically very large (d = 2.87). Diversification works!

━━ VARIABLES USED
• $d_i$ — Difference for each pair (Before − After)
• $\\bar{d}$ — Mean of the differences (−1.82%)
• $s_d$ — Standard deviation of the differences (0.635%)
• $n$ — Number of pairs (5)
• $t$ — Test statistic (−6.41)
• $df$ — Degrees of freedom ($n - 1 = 4$)
• Cohen's $d$ — Effect size ($|\\bar{d}| / s_d = 2.87$)

━━ KEY TAKEAWAYS
• The paired t-test tests for a systematic difference between two related measurements (same entity, two conditions).
• Variable order determines the sign: Pair = (Variable 1 − Variable 2). Negative mean difference → Variable 2 is larger.
• Check that the differences (not the raw values) are approximately normally distributed.
• Paired designs are more powerful than independent designs because they remove between-subject variability.
• An odd number of selected variables means the last one is unpaired and ignored.`,

  anovaGuide: `One-Way ANOVA tests whether the means of three or more independent groups differ significantly. It extends the independent t-test to multiple groups.

━━ HYPOTHESES
$H_0$: $\\mu_1 = \\mu_2 = \\ldots = \\mu_k$ (all group means are equal)
$H_1$: At least one group mean differs.

━━ CALCULATION
$$F = \\frac{MS_{\\text{between}}}{MS_{\\text{within}}}$$
$MS_{\\text{between}} = SS_{\\text{between}} \, / \, (k - 1)$
$MS_{\\text{within}} = SS_{\\text{within}} \, / \, (N - k)$
where $k$ = number of groups, $N$ = total observations.

━━ DATA REQUIREMENTS
• 1st variable = dependent (continuous numeric), 2nd variable = factor/grouping variable (numeric codes defining 2+ groups).
• Sample size: Each group needs N ≥ 2. Balanced groups recommended.
• Assumptions: Normality within groups, homogeneity of variances (Levene's test), independence.
• If Levene's p < 0.05, variance assumption is violated — interpret results cautiously.

━━ HOW TO USE IN THIS APP
1. Select "One-Way ANOVA" from Analyze → Compare Means.
2. First variable = dependent variable (what you're measuring, e.g., returns).
3. Second variable = factor (group codes, e.g., sector numbers, quintile labels).
4. Click ▶ Run.

━━ INTERPRETING RESULTS
• Descriptives: Per-group N, Mean, Std. Deviation, 95% CI.
• Levene's Test: p < 0.05 → group variances differ. Consider Kruskal-Wallis instead.
• ANOVA Table:
  — F: Higher = more evidence that at least one group differs.
  — Sig.: p < 0.05 → significant difference exists (but doesn't say which groups).
• Effect Sizes: $\\eta^2$ (eta-squared) = variance explained. 0.01 small, 0.06 medium, 0.14 large.
• Post-Hoc (Bonferroni): Pairwise comparisons showing which specific groups differ.

━━ PORTFOLIO EXAMPLE
"Do returns differ across market-cap quintiles?"
→ Dependent = daily return, Factor = quintile code (1–5).

━━ COMMON PITFALLS
• Significant F only tells you groups differ — always check post-hoc for specifics.
• With very unequal group sizes, consider Welch's ANOVA.
• Non-normal data? Use Kruskal-Wallis H test (nonparametric alternative).

━━ WORKED EXAMPLE
Do mean returns differ across 3 sectors?

| Tech    | Healthcare | Energy  |
|:-------:|:----------:|:-------:|
| 1.2%    | 0.6%       | −0.3%   |
| 0.8%    | 0.9%       | 0.1%    |
| 1.5%    | 0.4%       | −0.8%   |
| 0.9%    | 0.7%       | 0.2%    |

Group means: Tech = 1.10%, Health = 0.65%, Energy = −0.20%
Grand mean: $\\bar{x} = 0.517\\%$

$SS_{between} = 4[(1.10 - 0.517)^2 + (0.65 - 0.517)^2 + (-0.20 - 0.517)^2]$
$= 4[0.340 + 0.018 + 0.514] = 3.488$

$SS_{within} = \\sum (x_{ij} - \\bar{x}_j)^2 = 0.34 + 0.14 + 0.58 = 1.06$

$$F = \\frac{3.488 / 2}{1.06 / 9} = \\frac{1.744}{0.118} = 14.81$$

$df_1 = 2, df_2 = 9$, critical $F_{0.05} = 4.26$. Since $14.81 > 4.26$ → $p < 0.05$.
$\\eta^2 = 3.488 / (3.488 + 1.06) = 0.767$ → very large effect.

Post-hoc (Bonferroni): Tech vs. Energy → significant. Tech vs. Healthcare → borderline. Healthcare vs. Energy → not significant.

Interpretation: At least one sector has a different mean return. The effect is very large ($\\eta^2 = 0.77$). Post-hoc tests reveal Tech significantly outperforms Energy in this sample.

━━ VARIABLES USED
• $k$ — Number of groups (3 sectors)
• $N$ — Total observations (12)
• $\\bar{x}_j$ — Group means (Tech = 1.10%, Health = 0.65%, Energy = −0.20%)
• $\\bar{x}$ — Grand mean (0.517%)
• $SS_{between}$ — Sum of squares between groups (3.488)
• $SS_{within}$ — Sum of squares within groups (1.06)
• $MS$ — Mean squares ($SS / df$)
• $F$ — Test statistic (14.81)
• $\\eta^2$ — Effect size: proportion of total variance explained by groups (0.767)

━━ KEY TAKEAWAYS
• A significant F-statistic only tells you that at least one group differs — always run post-hoc tests to find out which groups.
• $\\eta^2$ benchmarks: 0.01 = small, 0.06 = medium, 0.14 = large. Values above 0.14 are very large effects.
• ANOVA assumes equal variances across groups — if Levene's test is significant, use Welch's ANOVA or Kruskal-Wallis.
• With very unequal group sizes, statistical power drops and results become less reliable.
• Post-hoc methods (Bonferroni, Tukey) correct for multiple comparisons to control false positive rate.`,

  mannWhitneyGuide: `The Mann-Whitney U Test is the nonparametric alternative to the independent-samples t-test. It tests whether two independent groups come from the same distribution.

━━ WHEN TO USE INSTEAD OF T-TEST
Use Mann-Whitney when:
• Data is ordinal (ranked) rather than interval/ratio.
• Data is heavily skewed or has outliers.
• The normality assumption is violated.
• Sample sizes are small and non-normal.

━━ CALCULATION
All values from both groups are combined and ranked. Ties receive average ranks.
$U_1 = R_1 - \\frac{n_1(n_1+1)}{2}$, \\quad $U_2 = R_2 - \\frac{n_2(n_2+1)}{2}$
$U = \\min(U_1, U_2)$. For large samples, $U$ is converted to a $Z$-score with continuity correction.

━━ DATA REQUIREMENTS
• 1st variable = test variable (at least ordinal scale), 2nd variable = grouping variable (two groups).
• Sample size: Each group needs at least 1 observation. N ≥ 10 per group recommended.
• No distributional assumptions required (no normality needed).

━━ HOW TO USE IN THIS APP
1. Select "Mann-Whitney U" from Analyze → Nonparametric Tests.
2. First variable = what you're comparing (e.g., returns).
3. Second variable = grouping variable (e.g., coded 0/1 for two sectors).
4. Click ▶ Run.

━━ INTERPRETING RESULTS
• Ranks: Mean Rank and Sum of Ranks for each group. Higher mean rank = generally higher values.
• Test Statistics:
  — Mann-Whitney U: The test statistic.
  — Z: Normal approximation.
  — Asymp. Sig. (2-tailed): p < 0.05 → the two groups differ significantly.
  — Effect size r: $|Z| / \\sqrt{N}$. 0.1 = small, 0.3 = medium, 0.5 = large.

━━ PORTFOLIO EXAMPLE
"Do Value stocks have a different return distribution than Growth stocks?"
→ Put returns first, style-code (0 = value, 1 = growth) second.

━━ COMMON PITFALLS
• Mann-Whitney tests for distributional differences (not just means). Different shapes with the same median can also be "significant".
• For 3+ groups, use Kruskal-Wallis H instead.

━━ WORKED EXAMPLE
Do Value stocks have a different return distribution than Growth stocks?

Value (code=0): 0.3%, 1.1%, −0.5%, 0.8%, 0.2%
Growth (code=1): 1.5%, −1.2%, 2.0%, 0.4%, 1.8%

Step 1 — Combine and rank all 10 values:
Sorted: −1.2(G), −0.5(V), 0.2(V), 0.3(V), 0.4(G), 0.8(V), 1.1(V), 1.5(G), 1.8(G), 2.0(G)
Ranks:    1,       2,      3,      4,      5,      6,      7,      8,      9,      10

Rank sums: $R_V = 2+3+4+6+7 = 22$, $R_G = 1+5+8+9+10 = 33$

$U_V = 22 - \\frac{5 \\cdot 6}{2} = 22 - 15 = 7$
$U_G = 33 - \\frac{5 \\cdot 6}{2} = 33 - 15 = 18$
$U = \\min(7, 18) = 7$

Mean rank: Value = 4.4, Growth = 6.6 → Growth ranks higher on average.

For $n_1 = n_2 = 5$, critical $U_{0.05} = 2$. Since $7 > 2$ → $p > 0.05$ → not significant.

Interpretation: Growth stocks rank higher in returns, but with only 5 observations per group, the difference is not statistically significant. A larger sample would be needed (N ≥ 20 per group recommended).

━━ VARIABLES USED
• $n_1, n_2$ — Group sizes (both 5)
• $R_V, R_G$ — Rank sums for Value and Growth groups
• $U_V, U_G$ — Mann-Whitney U statistics for each group
• $U$ — Test statistic ($\\min(U_1, U_2) = 7$)
• Mean Rank — Average rank per group (Value = 4.4, Growth = 6.6)
• Effect size $r = |Z| / \\sqrt{N}$ (for large-sample Z approximation)

━━ KEY TAKEAWAYS
• Mann-Whitney tests differences in the entire distribution (not just means) — it can detect shape differences too.
• No normality assumption required — use it when data is skewed, ordinal, or contains outliers.
• Small samples (N < 10 per group) have very low power — non-significance may simply reflect insufficient data.
• For 3+ groups, use Kruskal-Wallis instead. Mann-Whitney is strictly for 2-group comparisons.
• Effect size $r$: 0.1 = small, 0.3 = medium, 0.5 = large.`,

  kruskalWallisGuide: `The Kruskal-Wallis H Test is the nonparametric alternative to one-way ANOVA. It tests whether three or more independent groups come from the same distribution using ranks.

━━ WHEN TO USE INSTEAD OF ANOVA
Use Kruskal-Wallis when:
• Data violates normality assumptions.
• Data is ordinal (ranked) rather than interval/ratio.
• You have outliers that would distort ANOVA results.
• Levene's test is significant (unequal variances).

━━ CALCULATION
All values are combined, ranked, and the rank sums per group are compared.
$$H = \\frac{12}{N(N+1)} \\sum_{i=1}^{k} \\frac{R_i^2}{n_i} - 3(N+1)$$
Corrected for ties. $H$ is compared to the $\\chi^2$ distribution with $df = k - 1$.

━━ DATA REQUIREMENTS
• 1st variable = dependent (at least ordinal), 2nd variable = factor (numeric group codes).
• At least 2 groups required. Works well with 3 or more.
• No distributional assumptions needed.

━━ HOW TO USE IN THIS APP
1. Select "Kruskal-Wallis" from Analyze → Nonparametric Tests.
2. First variable = dependent variable (e.g., returns).
3. Second variable = factor variable (e.g., sector codes, quintile labels).
4. Click ▶ Run.

━━ INTERPRETING RESULTS
• Ranks: N, Mean Rank, and Median for each group. Compare mean ranks to see which groups rank higher/lower.
• Test Statistics:
  — Kruskal-Wallis H: The test statistic ($\\approx \\chi^2$).
  — df: k − 1 (number of groups minus one).
  — Asymp. Sig.: p < 0.05 → at least one group's distribution differs.
  — $\\eta^2(H)$ effect size: 0.01 = small, 0.06 = medium, 0.14 = large.

━━ PORTFOLIO EXAMPLE
"Do monthly returns differ across four risk-tier groups?"
→ Dependent = monthly return, Factor = risk tier (1, 2, 3, 4).

━━ COMMON PITFALLS
• Significant H only means "at least one group differs" — manual post-hoc pairwise comparisons (Dunn's test) are needed.
• For only 2 groups, use Mann-Whitney U instead (more specific).

━━ WORKED EXAMPLE
Do monthly returns differ across 3 risk tiers (Conservative, Moderate, Aggressive)?

Cons.: 0.5%, 0.3%, 0.7%, 0.4% → Ranks among all 12: 2, 1, 5, 3
Mod.:  1.0%, 0.8%, 1.2%, 0.6% → Ranks: 8, 6, 9, 4
Aggr.: 2.1%, −0.5%, 1.5%, 3.0% → Ranks: 11, ¹, 10, 12
(¹ = rank for −0.5% is the lowest → rank 1... let me re-rank)

All sorted: −0.5, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 1.0, 1.2, 1.5, 2.1, 3.0
Ranks:       1,   2,   3,   4,   5,   6,   7,   8,   9,  10,  11,  12

$R_C = 2+3+4+6 = 15$, $\\bar{R}_C = 3.75$
$R_M = 5+7+8+9 = 29$, $\\bar{R}_M = 7.25$
$R_A = 1+10+11+12 = 34$, $\\bar{R}_A = 8.50$

$$H = \\frac{12}{12 \\cdot 13} \\left(\\frac{15^2}{4} + \\frac{29^2}{4} + \\frac{34^2}{4}\\right) - 3 \\cdot 13 = \\frac{12}{156}(56.25 + 210.25 + 289) - 39$$
$$= 0.0769 \\cdot 555.5 - 39 = 42.73 - 39 = 3.73$$

$df = 3 - 1 = 2$, critical $\\chi^2_{0.05} = 5.99$. Since $3.73 < 5.99$ → $p > 0.05$.

Interpretation: No significant difference across risk tiers (likely due to small N = 4 per group). Note: the Aggressive tier has the highest mean rank but also the most spread (−0.5% to 3.0%), consistent with higher risk.

━━ VARIABLES USED
• $k$ — Number of groups (3 risk tiers)
• $N$ — Total observations (12)
• $n_i$ — Group sizes (all 4)
• $R_i$ — Rank sum per group (Cons. = 15, Mod. = 29, Aggr. = 34)
• $\\bar{R}_i$ — Mean rank per group (3.75, 7.25, 8.50)
• $H$ — Kruskal-Wallis test statistic (3.73)
• $df$ — Degrees of freedom ($k - 1 = 2$)

━━ KEY TAKEAWAYS
• Kruskal-Wallis is the go-to when ANOVA assumptions (normality, equal variances) are violated.
• A significant H only tells you "at least one group differs" — you need pairwise post-hoc tests (Dunn's) to find which.
• The test compares mean ranks, not means — it detects distributional differences, not just location shifts.
• For only 2 groups, use Mann-Whitney U instead (more specific and powerful).
• Small groups (N < 5) have very low power — increase sample size before concluding "no difference."`,

  crosstabsGuide: `Crosstabs (Cross-Tabulation) analyzes the relationship between two categorical variables using contingency tables and Chi-Square tests.

━━ WHEN TO USE
Use Crosstabs when both variables are categorical (or categorized continuous data) and you want to know if they are independent or associated.

━━ CALCULATION
$$\\chi^2 = \\sum \\frac{(O_i - E_i)^2}{E_i}$$
Expected frequency: $E = \\frac{\\text{Row total} \\times \\text{Column total}}{\\text{Grand total}}$
$df = (r - 1)(c - 1)$, where $r$ = rows, $c$ = columns.

━━ DATA REQUIREMENTS
• Both variables should be categorical or have a small number of distinct values.
• Expected frequencies should be $\\geq 5$ in at least 80% of cells for valid $\\chi^2$ tests.
• Sample size: $N \\geq 20$ recommended. Small samples → Fisher's exact test preferred.
• 1st variable = row variable, 2nd variable = column variable.

━━ HOW TO USE IN THIS APP
1. Select "Crosstabs" from Analyze → Descriptive Statistics.
2. First variable = row variable, Second = column variable.
3. Click ▶ Run.
Note: Continuous data needs to be recoded into categories first (use Data Editor → Transform → Recode).

━━ INTERPRETING RESULTS
• Cross-Tabulation Table: Shows observed counts, expected counts, row %, column %, and adjusted residuals.
  — Adjusted Residual |> 1.96|: This cell deviates significantly from expected.
• Chi-Square Tests:
  — Pearson $\\chi^2$: The main test. Sig. < 0.05 → variables are associated.
  — Likelihood Ratio: Alternative (better for small expected frequencies).
• Effect Sizes:
  — Phi ($\\varphi$): For 2×2 tables only. Like Pearson $r$ (range −1 to +1).
  — Cramér's $V$: For any table size. 0 = no association, 1 = perfect. 0.1 small, 0.3 medium, 0.5 large.

━━ PORTFOLIO EXAMPLE
"Is sector allocation associated with profitability category (profit/loss)?"
→ Row = sector code, Column = profit/loss indicator (coded 0/1).

━━ COMMON PITFALLS
• Do NOT use with continuous variables directly — bin them first.
• Small expected frequencies (< 5) make $\\chi^2$ unreliable.
• $\\chi^2$ tests association, not causation.

━━ WORKED EXAMPLE
Is sector (Tech vs. Finance) associated with profitability (Profit vs. Loss)?

Observed frequencies:
|            | Profit | Loss | Total |
|:-----------|:------:|:----:|:-----:|
| Tech       |   30   |  10  |   40  |
| Finance    |   20   |  20  |   40  |
| Total      |   50   |  30  |   80  |

Expected frequencies (under independence):
$E_{Tech,Profit} = \\frac{40 \\times 50}{80} = 25$, $E_{Tech,Loss} = \\frac{40 \\times 30}{80} = 15$
$E_{Fin,Profit} = 25$, $E_{Fin,Loss} = 15$

$$\\chi^2 = \\frac{(30-25)^2}{25} + \\frac{(10-15)^2}{15} + \\frac{(20-25)^2}{25} + \\frac{(20-15)^2}{15}$$
$$= 1.0 + 1.667 + 1.0 + 1.667 = 5.333$$

$df = (2-1)(2-1) = 1$. Critical $\\chi^2_{0.05} = 3.841$. Since $5.333 > 3.841$ → $p < 0.05$.

Cramér's $V = \\sqrt{5.333 / 80} = 0.258$ → small-to-medium effect.
Adj. Residual for Tech+Profit: $\\frac{30-25}{\\sqrt{25 \\cdot 0.5 \\cdot 0.5}} = 2.0$ → this cell is significantly over-represented.

Interpretation: Sector and profitability are significantly associated. Tech companies are more likely to be profitable than Finance companies in this sample. Effect size (V = 0.26) is moderate.

━━ VARIABLES USED
• $O_i$ — Observed frequencies in each cell
• $E_i$ — Expected frequencies under independence ($\\frac{\\text{Row} \\times \\text{Col}}{\\text{Total}}$)
• $\\chi^2$ — Chi-square test statistic (5.333)
• $df$ — Degrees of freedom: $(r-1)(c-1) = 1$
• Cramér's $V$ — Effect size for association (0.258)
• Adjusted Residual — Cell-level significance measure (> 1.96 = significant)

━━ KEY TAKEAWAYS
• Crosstabs only works with categorical variables — continuous data must be recoded into bins first.
• Expected cell frequencies should be ≥ 5 in at least 80% of cells; otherwise use Fisher's exact test.
• $\\chi^2$ tests whether an association exists, not how strong it is — always report Cramér's V for effect size.
• Cramér's V benchmarks: 0.1 = small, 0.3 = medium, 0.5 = large.
• Adjusted residuals > 1.96 identify which specific cells contribute most to the overall association.`,

  welchTGuide: `Welch's T-Test is a robust variant of the independent-samples t-test that does NOT assume equal variances between groups. It is the recommended default for two-group mean comparisons.

━━ WHEN TO USE
• Comparing means of two independent groups when variances may differ.
• When Levene's test is significant ($p < 0.05$) in a standard independent t-test.
• As the default — Welch's test is never wrong even when variances ARE equal.

━━ HYPOTHESES
$H_0$: $\\mu_1 = \\mu_2$ (no difference between group means)
$H_1$: $\\mu_1 \\neq \\mu_2$ (group means differ)

━━ CALCULATION
$$t = \\frac{\\bar{x}_1 - \\bar{x}_2}{\\sqrt{\\frac{s_1^2}{n_1} + \\frac{s_2^2}{n_2}}}$$

Welch-Satterthwaite degrees of freedom:
$$df = \\frac{\\left(\\frac{s_1^2}{n_1} + \\frac{s_2^2}{n_2}\\right)^2}{\\frac{(s_1^2/n_1)^2}{n_1-1} + \\frac{(s_2^2/n_2)^2}{n_2-1}}$$

━━ DATA REQUIREMENTS
• Two independent groups (same as independent t-test).
• No equal-variance assumption needed (that is the whole point).
• Approximate normality still preferred, but robust for N ≥ 30.

━━ HOW TO USE IN THIS APP
The Independent T-Test automatically reports both the pooled (equal variances) and Welch (unequal variances) results. Check Levene's test:
• $p \\geq 0.05$: Either row is valid (Welch is still fine).
• $p < 0.05$: Use the Welch (unequal variances) row.

━━ INTERPRETING RESULTS
• The $t$ statistic, $p$-value, and CI are interpreted the same as a standard t-test.
• Welch's $df$ is not an integer — this is normal and expected.
• Cohen's $d$ is computed the same way.

━━ PORTFOLIO CONTEXT
Use Welch when comparing returns across groups that may have different volatilities (e.g., large-cap vs. small-cap, bull vs. bear regimes). Different volatilities mean unequal variances — exactly what Welch handles.

━━ WORKED EXAMPLE
Large-cap returns: 0.5%, 0.3%, 0.8%, 0.6% → $\\bar{x}_1 = 0.55\\%$, $s_1 = 0.208\\%$
Small-cap returns: 1.5%, −0.8%, 2.1%, −0.5%, 1.0%, 0.3% → $\\bar{x}_2 = 0.60\\%$, $s_2 = 1.079\\%$

Levene's test: $p = 0.02$ → variances are significantly different → use Welch.

$$t = \\frac{0.55 - 0.60}{\\sqrt{\\frac{0.208^2}{4} + \\frac{1.079^2}{6}}} = \\frac{-0.05}{\\sqrt{0.0108 + 0.1940}} = \\frac{-0.05}{0.453} = -0.110$$

Welch $df \\approx 5.3$. $p \\gg 0.05$ → not significant.

Interpretation: Despite very different volatilities ($s_1 = 0.21\\%$ vs. $s_2 = 1.08\\%$), the mean returns are virtually identical. Welch's test correctly handles the 5x-difference in variance. A pooled t-test would have produced biased results here.

━━ VARIABLES USED
• $\\bar{x}_1, \\bar{x}_2$ — Group means
• $s_1, s_2$ — Group standard deviations (unequal: 0.208 vs. 1.079)
• $n_1, n_2$ — Group sizes (4 and 6)
• $t$ — Welch test statistic (−0.110)
• $df$ — Welch-Satterthwaite degrees of freedom (≈ 5.3, non-integer)

━━ KEY TAKEAWAYS
• Welch's test is always safe to use — it reduces to the pooled t-test when variances are equal.
• Many statisticians recommend Welch as the default over the pooled t-test.
• The non-integer degrees of freedom are expected — it is part of the Welch-Satterthwaite correction.
• When Levene's test is significant, the pooled t-test may give misleading p-values.
• Welch handles unequal group sizes better than the pooled test.`,

  welchAnovaGuide: `Welch's ANOVA is a robust version of one-way ANOVA that does not assume equal variances (homoscedasticity) across groups.

━━ WHEN TO USE INSTEAD OF STANDARD ANOVA
• When Levene's test is significant ($p < 0.05$) — group variances differ.
• When group sizes are very unequal.
• As a default — Welch's ANOVA is always valid.

━━ CALCULATION
The Welch F-statistic uses weighted group means with inverse-variance weights instead of equal weighting:
$$F_W = \\frac{\\frac{1}{k-1} \\sum w_i (\\bar{x}_i - \\tilde{x})^2}{1 + \\frac{2(k-2)}{k^2-1} \\sum \\frac{(1-w_i/\\sum w_j)^2}{n_i - 1}}$$
where $w_i = n_i / s_i^2$, $\\tilde{x} = \\sum w_i \\bar{x}_i / \\sum w_i$.

━━ DATA REQUIREMENTS
• Same as standard ANOVA (1st var = dependent, 2nd = factor).
• Does NOT require equal variances (Levene's can be significant).
• Still assumes approximate normality within groups.

━━ INTERPRETING RESULTS
• The Welch F-statistic and p-value are interpreted the same as standard ANOVA.
• Degrees of freedom may not be integers (Welch-Satterthwaite correction).
• Post-hoc: Use Games-Howell instead of Bonferroni when variances are unequal.

━━ PORTFOLIO CONTEXT
Different asset classes or sectors often have very different volatilities. When comparing returns across 3+ groups with unequal variance (e.g., bonds vs. equities vs. crypto), Welch's ANOVA is the correct choice.

━━ KEY TAKEAWAYS
• Welch's ANOVA is the robust alternative when Levene's test rejects equal variances.
• Use Games-Howell post-hoc tests instead of Bonferroni/Tukey for unequal-variance groups.
• For non-normal data with unequal variances, Kruskal-Wallis is a safer nonparametric alternative.
• The standard ANOVA is a special case of Welch's ANOVA when all group variances happen to be equal.`,

  pcaGuide: `Principal Component Analysis (PCA) reduces the dimensionality of a dataset by finding new orthogonal variables (principal components) that capture the most variance.

━━ WHAT IS PCA?
PCA transforms $p$ correlated variables into $p$ uncorrelated principal components (PCs), ordered by how much variance each explains.
• PC1 explains the most variance, PC2 the second most (orthogonal to PC1), etc.
• Each PC is a linear combination of the original variables.

━━ CALCULATION
1. Standardize all variables (mean = 0, std = 1).
2. Compute the correlation (or covariance) matrix.
3. Extract eigenvalues ($\\lambda_1 \\geq \\lambda_2 \\geq \\ldots$) and eigenvectors.
4. Variance explained by PC$_k$: $\\frac{\\lambda_k}{\\sum \\lambda_i} \\times 100\\%$

━━ DATA REQUIREMENTS
• All variables must be continuous numeric.
• At least 3 variables recommended (PCA with 2 variables is trivial).
• N ≥ 5 × number of variables as a rule of thumb.
• Variables should be reasonably correlated — if all correlations are near 0, PCA won't help.
• KMO measure > 0.6 and Bartlett's test significant ($p < 0.05$) suggest PCA is appropriate.

━━ INTERPRETING RESULTS
• Eigenvalues: How much variance each component captures. Keep components with eigenvalue > 1 (Kaiser criterion) or use the scree plot elbow.
• Loadings: Correlation of each original variable with each PC. High loadings on PC1 suggest the variable is part of the dominant pattern.
• Scree Plot: Eigenvalues plotted in order — look for the "elbow" where values level off.
• Cumulative Variance: Retain enough PCs to explain ≥ 70–80% of total variance.

━━ PORTFOLIO CONTEXT
PCA reveals the hidden factors driving asset returns. In a portfolio of 30 stocks, PC1 often captures the market factor (all stocks moving together), PC2 might capture a sector rotation, and PC3 interest-rate sensitivity.

━━ WORKED EXAMPLE
3 stock returns (AAPL, MSFT, GOOGL) over 252 days.

| Component | Eigenvalue | Variance % | Cumulative % |
|:---------:|:----------:|:----------:|:------------:|
|   PC1     |    2.31    |   77.0%    |    77.0%     |
|   PC2     |    0.52    |   17.3%    |    94.3%     |
|   PC3     |    0.17    |    5.7%    |   100.0%     |

Loadings on PC1: AAPL = 0.58, MSFT = 0.60, GOOGL = 0.55 → all load similarly → PC1 = "Tech market factor."

Interpretation: 77% of the variance in these 3 stocks is driven by a single common factor (the tech market). Diversification within these 3 stocks is limited — you need assets outside tech.

━━ VARIABLES USED
• Eigenvalue ($\\lambda_k$) — Variance captured by component $k$
• Loadings — Correlation of each variable with each PC
• KMO — Kaiser-Meyer-Olkin sampling adequacy measure
• Bartlett's test — Tests if the correlation matrix differs from identity

━━ KEY TAKEAWAYS
• PCA reduces dimensionality — use it when you have many correlated variables.
• PC1 in stock portfolios almost always represents the broad market factor.
• Keep components with eigenvalue > 1 (Kaiser) or use the scree plot elbow method.
• High loadings reveal which variables "belong together" — they move in the same direction.
• PCA works best when variables are correlated. If correlations are all near zero, PCA is not informative.`,

  factorAnalysisGuide: `Factor Analysis identifies latent (hidden) factors that explain the correlations among observed variables. Unlike PCA, it explicitly models shared variance vs. unique variance.

━━ PCA vs. FACTOR ANALYSIS
• PCA: Components are mathematical constructs that maximize variance. No error model.
• Factor Analysis: Factors are latent constructs. Each variable = factor loadings × factors + unique error.
• Use PCA for data reduction. Use Factor Analysis for theory testing (e.g., "are these 5 stocks driven by 2 underlying factors?").

━━ THE MODEL
$$X_i = l_{i1} F_1 + l_{i2} F_2 + \\ldots + l_{ik} F_k + \\varepsilon_i$$
where $l_{ij}$ = loading of variable $i$ on factor $j$, $F_j$ = latent factor, $\\varepsilon_i$ = unique variance.

━━ DATA REQUIREMENTS
• Same as PCA: continuous numeric, N ≥ 5 × variables.
• KMO > 0.6 and Bartlett's test significant.
• Extraction methods: Principal Axis Factoring, Maximum Likelihood.
• Rotation: Varimax (orthogonal), Promax (oblique/correlated factors).

━━ PORTFOLIO CONTEXT
Factor Analysis identifies hidden risk factors in a portfolio. If 3 factors explain 90% of return covariance, you can reduce hedging from 50 individual positions to 3 factor exposures.

━━ KEY TAKEAWAYS
• Factor Analysis assumes latent constructs exist — PCA does not.
• Rotation (Varimax/Promax) makes loadings easier to interpret.
• Factor scores can be saved and used as new variables in subsequent analyses (regression, clustering).
• In portfolio theory, Fama-French factors (Market, Size, Value) are examples of latent factors.`,

  multivariateOverviewGuide: `Multivariate analysis examines relationships among three or more variables simultaneously. It goes beyond bivariate methods (which look at only 2 variables at a time).

━━ OVERVIEW OF MULTIVARIATE METHODS

| Method | Purpose | Variables | Scale |
|:-------|:--------|:----------|:------|
| Multiple Regression | Predict Y from multiple X | 1 Y + 2+ X | Continuous |
| PCA | Reduce dimensions | 3+ X | Continuous |
| Factor Analysis | Find latent factors | 3+ X | Continuous |
| MANOVA | Compare groups on multiple Y | 2+ Y + 1 factor | Continuous Y |
| Discriminant Analysis | Classify into groups | 2+ X + 1 group | Continuous X |
| Cluster Analysis | Find natural groupings | 2+ X | Continuous |
| Canonical Correlation | Relate two sets of variables | 2+ X + 2+ Y | Continuous |

━━ WHEN TO USE MULTIVARIATE METHODS
• When you have 3+ variables and bivariate analysis misses the full picture.
• When controlling for confounders (partial correlation, multiple regression).
• When you want to reduce complexity (PCA, Factor Analysis).
• When you need to classify observations into groups (Discriminant, Cluster).

━━ PORTFOLIO CONTEXT
Modern portfolio theory is inherently multivariate:
• Correlation matrices of 50+ stocks are multivariate data structures.
• Factor models (CAPM → Fama-French → Multi-factor) are multivariate regressions.
• Risk decomposition (systematic vs. idiosyncratic) requires multivariate analysis.
• Cluster analysis can group stocks by behavioral similarity, improving diversification.

━━ KEY TAKEAWAYS
• Bivariate methods (single correlation, single t-test) can miss confounding and interaction effects.
• Start with descriptives → correlation matrix → decide which multivariate method fits.
• Sample size rules: N ≥ 10 × number of variables for reliable multivariate results.
• Always check assumptions (normality, linearity, multicollinearity) before running multivariate analyses.`,

  assumptionCheckGuide: `Before running a statistical test, its assumptions must be checked. If assumptions are violated, the test may produce misleading results.

━━ COMMON ASSUMPTIONS

| Test | Normality | Equal Variance | Independence | Scale |
|:-----|:---------:|:--------------:|:------------:|:------|
| t-Test (1-sample) | Yes* | — | Yes | Interval/Ratio |
| t-Test (independent) | Yes* | Levene's | Yes | Interval/Ratio |
| t-Test (paired) | Diffs normal* | — | Pairs indep. | Interval/Ratio |
| ANOVA | Yes* | Levene's | Yes | Interval/Ratio |
| Pearson $r$ | Bivariate normal | — | Yes | Interval/Ratio |
| Regression | Residuals normal | Homoscedastic | Independent errors | Interval/Ratio |
| Mann-Whitney | No | No | Yes | Ordinal+ |
| Kruskal-Wallis | No | No | Yes | Ordinal+ |
| $\\chi^2$ | No | No | Yes | Nominal+ |

*With N ≥ 30, the Central Limit Theorem makes the normality assumption less critical.

━━ NORMALITY CHECKS
• Visual: Histogram, Q-Q plot.
• Tests: Shapiro-Wilk (N < 50), Kolmogorov-Smirnov (N ≥ 50), Jarque-Bera.
• If violated: Use nonparametric alternative (Mann-Whitney, Kruskal-Wallis, Spearman).

━━ EQUAL VARIANCE CHECKS
• Test: Levene's test. $p < 0.05$ → variances differ.
• If violated: Use Welch's t-test or Welch's ANOVA.

━━ DECISION FLOWCHART
1. Check scale level → determines which tests are valid.
2. Check normality → determines parametric vs. nonparametric.
3. Check equal variances → determines pooled vs. Welch.
4. Check sample size → determines statistical power.

━━ WHAT THIS APP DOES
The Analysis Recommender (below the variable selector) automatically checks:
• How many variables are selected and their scale levels.
• Sample size relative to the method's requirements.
• Distribution shape (skewness, kurtosis) for normality.
• Variance equality across groups (Levene's test).

If an assumption is not met, the app recommends the appropriate alternative test.

━━ KEY TAKEAWAYS
• Every parametric test has a nonparametric alternative — know the pairs: t-test ↔ Mann-Whitney, ANOVA ↔ Kruskal-Wallis, Pearson ↔ Spearman.
• Normality matters less for large samples (N ≥ 30) due to the Central Limit Theorem.
• Unequal variances → use Welch's correction (t-test or ANOVA).
• Always check assumptions BEFORE interpreting test results.`,

  // ══════════════════════════════════════════════════════════
  // APP WORKFLOW GUIDES
  // ══════════════════════════════════════════════════════════

  variableSelectorGuide: `The Variable Selector lets you choose which columns from which datasets to analyze. You can combine variables from multiple datasets.

━━ HOW IT WORKS
• Left panel: All available variables from all loaded datasets, with type icons, sparklines, and quick stats.
• Right panel: Your selected variables — the ones that will be analyzed when you click Run.
• Click a variable to select/deselect it. Use the filter/search to find variables quickly.
• Variables from different datasets are automatically merged by date alignment.

━━ VARIABLE ORDER MATTERS
For some methods, the order of selected variables determines their role:
• Regression: 1st variable = Dependent (Y), rest = Independent (X).
• Independent T / Mann-Whitney: 1st = test variable, 2nd = grouping variable.
• ANOVA / Kruskal-Wallis: 1st = dependent, 2nd = factor (grouping).
• Paired T: Variables paired in order: (1st, 2nd) = pair 1, (3rd, 4th) = pair 2.
• Partial Correlation: Last variable = control variable.
• Descriptives, Frequencies, Explore: All variables analyzed equally.

━━ CROSS-DATASET SELECTION
When you select variables from different datasets (e.g., AAPL Close + MSFT Close), the app:
1. Finds common dates across all selected datasets.
2. Aligns values by date.
3. Applies the selected merge strategy (inner join, forward fill, etc.).
Row counts may differ from individual datasets because only overlapping dates are kept.

━━ TIPS
• Expand a variable (▸) to see a sparkline chart and quick statistics.
• Variables with no valid numeric data are not suitable for most analyses.
• Group by "Dataset" to see which variables come from which source.`,

  crossDatasetMergeGuide: `When you analyze variables from different datasets, the app must merge them by date alignment. The merge strategy controls how date gaps are handled.

━━ STRATEGIES
• Inner Join: Only keeps dates present in ALL selected datasets. Safest but may lose data.
• Forward Fill: Fills missing dates by carrying the last known value forward. Common for financial data.
• Backward Fill: Fills from the next known value.
• Linear Interpolation: Estimates missing values between known points.
• Drop NA: Uses the union of all dates, then drops rows with any missing values.

━━ WHEN DOES THIS MATTER?
• Datasets with different trading calendars (e.g., US stocks vs. crypto — crypto trades on weekends).
• Datasets with different start/end dates (e.g., IPOs at different times).
• Mixed frequencies (daily returns vs. monthly macro data).

━━ HOW TO CHOOSE
• For standard stock analysis: Forward Fill is usually best.
• For precise statistical tests: Inner Join ensures no interpolated data.
• Check the merge info (row count) to see how much data is retained.

━━ IN THIS APP
The merge strategy selector appears when you have variables from multiple datasets selected. The row count updates in real-time to show how many observations will be used.`,

  datasetOverviewGuide: `The Dataset Quick Overview shows a collapsible summary of all loaded datasets, including the number of variables, date ranges, and data frequency.

━━ HOW TO USE
• Click on a dataset name to switch the Data Editor to that dataset.
• Use this panel to verify that all your data sources are loaded correctly.
• Check for discrepancies in date ranges or row counts that might affect cross-dataset analysis.

━━ WHAT TO LOOK FOR
• Row count differences: Datasets with very different row counts may have alignment issues.
• Frequency: Mixing daily and monthly data requires careful interpretation.
• Loaded datasets: All datasets you've imported or loaded from the public/data folder appear here.`,

  // ══════════════════════════════════════════════════════════
  // DESCRIPTIVE STATISTICS — Individual Metrics
  // ══════════════════════════════════════════════════════════

  count: `Number of valid (non-missing) observations in the sample.

━━ DETAILS
Counts all values that are not NaN, null, or undefined. A low count reduces statistical power — parametric tests need at least 30 observations for reliable results.

━━ IN THIS APP
When merging datasets from different tickers, N may vary because stocks have different listing dates. Check N before running analyses to ensure sufficient data.`,

  missing: `Number of missing or invalid values in the variable.

━━ DETAILS
Missing values are excluded from all calculations (listwise or pairwise). A high missing rate (> 10%) may bias results — check if values are missing randomly or systematically.

━━ IN THIS APP
Use Data Editor → Variable View to inspect missing-value patterns. After cross-dataset merging, some dates may produce NaN if a ticker wasn't listed yet.`,

  mean: `Arithmetic Mean — the sum of all values divided by the count.

━━ FORMULA
$$\\bar{x} = \\frac{\\sum x_i}{n}$$

━━ INTERPRETATION
The "center of gravity" of the data. Sensitive to outliers — extreme values pull the mean toward them.
• Mean ≈ Median → symmetric distribution.
• Mean >> Median → right-skewed (common for absolute returns).
• Mean << Median → left-skewed.

━━ PORTFOLIO CONTEXT
The mean return is the primary performance indicator. Annualize daily means: $\\mu_{\\text{annual}} \\approx \\mu_{\\text{daily}} \\times 252$.`,

  median: `Median — the middle value when data is sorted. 50% of values lie above, 50% below.

━━ FORMULA
For odd N: the middle value. For even N: average of the two middle values.

━━ INTERPRETATION
More robust to outliers than the mean. If the median differs substantially from the mean, the distribution is skewed.

━━ PORTFOLIO CONTEXT
Use median returns when distributions have fat tails or extreme kickers. Median is a better "typical" return than mean for skewed financial data.`,

  mode: `Mode — the most frequently occurring value. May not be unique for continuous data.

━━ INTERPRETATION
For continuous data, the mode is often not very meaningful (many unique values). Most useful for categorical or discretized data.
If multiple values share the highest frequency, the smallest is reported.`,

  std: `Standard Deviation — measures the average distance of values from the mean.

━━ FORMULA
$$s = \\sqrt{\\frac{\\sum (x_i - \\bar{x})^2}{n - 1}}$$
(sample standard deviation, using $n-1$ for unbiased estimate)

━━ INTERPRETATION
• Small SD → values clustered near the mean.
• Large SD → values spread widely.
• For a normal distribution, ~68% of data falls within $\\pm 1\\sigma$, ~95% within $\\pm 2\\sigma$.

━━ PORTFOLIO CONTEXT
Standard deviation equals volatility. Annualize: $\\sigma_{\\text{annual}} \\approx \\sigma_{\\text{daily}} \\times \\sqrt{252}$. Compare SD across assets to gauge relative risk.`,

  variance: `Variance — the average of squared deviations from the mean. Variance = $s^2$.

━━ FORMULA
$$s^2 = \\frac{\\sum (x_i - \\bar{x})^2}{n - 1}$$

━━ INTERPRETATION
Same information as Standard Deviation but in squared units. Variance is used in portfolio theory (covariance matrices) and ANOVA calculations. For interpretation, SD is usually more intuitive.`,

  min: `Minimum — the smallest observed value in the sample.

━━ PORTFOLIO CONTEXT
Minimum return represents the worst single-period loss. Important for drawdown analysis and stress testing.`,

  max: `Maximum — the largest observed value in the sample.

━━ PORTFOLIO CONTEXT
Maximum return represents the best single-period gain. Extreme maxima may indicate outliers or unusual events.`,

  range: `Range = Max − Min. The total spread of the data.

━━ FORMULA
$$R = x_{\\max} - x_{\\min}$$

━━ INTERPRETATION
Simple measure of dispersion but very sensitive to outliers. Use IQR for a more robust measure. A very large range relative to the standard deviation indicates potential outliers.`,

  skewness: `Skewness — measures asymmetry of the distribution.

━━ FORMULA
$$g_1 = \\frac{n}{(n-1)(n-2)} \\sum\\!\\left(\\frac{x_i - \\bar{x}}{s}\\right)^{\\!3}$$
(adjusted Fisher-Pearson standardized moment coefficient)

━━ VALUES
• 0 = perfectly symmetric (like a normal distribution).
• > 0 = right-skewed (long right tail, more extreme positive values).
• < 0 = left-skewed (long left tail, more extreme negative values).

━━ SIGNIFICANCE
Skewness S.E. is provided. If |Skewness / S.E.| > 2, the skew is statistically significant.

━━ PORTFOLIO CONTEXT
Financial returns are often slightly negatively skewed (more crash risk than upside). Positive skew is desirable; negative skew means tail risk.`,

  kurtosis: `Kurtosis (excess) — measures tail heaviness relative to a normal distribution.

━━ FORMULA
$$g_2 = \\frac{n(n+1)}{(n-1)(n-2)(n-3)} \\sum\\!\\left(\\frac{x_i - \\bar{x}}{s}\\right)^{\\!4} - \\frac{3(n-1)^2}{(n-2)(n-3)}$$
(excess kurtosis, sample-corrected; a normal distribution has $g_2 = 0$)

━━ VALUES
• 0 = normal tails (mesokurtic).
• > 0 = heavier tails than normal (leptokurtic) — more extreme outliers.
• < 0 = lighter tails than normal (platykurtic) — fewer extreme values.

━━ PORTFOLIO CONTEXT
Financial returns are almost always leptokurtic (positive excess kurtosis). This means extreme events (crashes, rallies) occur more often than a normal model predicts. Essential for risk management — normal-distribution-based VaR underestimates tail risk.`,

  cv: `Coefficient of Variation: $CV = s \, / \, \\bar{x}$. A dimensionless measure of relative variability.

━━ FORMULA
$$CV = \\frac{s}{\\bar{x}} \\times 100\\%$$

━━ INTERPRETATION
Useful for comparing variability across variables with different scales or means. Higher CV = more relative variability. Only meaningful when the mean is > 0 and on a ratio scale.`,

  sem: `Standard Error of the Mean: $SEM = s \, / \, \\sqrt{n}$.

━━ FORMULA
$$SEM = \\frac{s}{\\sqrt{n}}$$

━━ INTERPRETATION
Estimates the precision of the sample mean as an estimate of the population mean. A smaller SEM means the sample mean is a more precise estimate. SEM decreases as sample size increases.`,

  iqr: `Interquartile Range: $IQR = Q_3 - Q_1$. The range of the middle 50% of data.

━━ FORMULA
$$IQR = Q_3 - Q_1$$

━━ INTERPRETATION
A robust measure of spread — not affected by outliers (unlike Range or SD). Used to define outlier boundaries: values below $Q_1 - 1.5 \\times IQR$ or above $Q_3 + 1.5 \\times IQR$ are flagged as outliers in boxplots.`,

  q1: `25th percentile (first quartile). 25% of values fall below this point.`,
  q3: `75th percentile (third quartile). 75% of values fall below this point.`,
  p5: `5th percentile — only 5% of observations fall below this value. Approximates the VaR(95%) in risk analysis.`,
  p10: `10th percentile — 10% of observations fall below this value.`,
  p25: `25th percentile (Q1) — 25% of observations fall below this value.`,
  p50: `50th percentile (Median) — splits the data into two equal halves.`,
  p75: `75th percentile (Q3) — 75% of observations fall below this value.`,
  p90: `90th percentile — 90% of observations fall below this value.`,
  p95: `95th percentile — 95% of observations fall below this value. Important for identifying extreme positive returns.`,

  trimmedMean5: `5% Trimmed Mean — the mean after removing the lowest and highest 5% of values.

━━ FORMULA
$$\\bar{x}_{\\text{trim}} = \\frac{1}{n - 2k} \\sum_{i=k+1}^{n-k} x_{(i)}, \\quad k = \\lfloor 0.05 \\cdot n \\rfloor$$
where $x_{(i)}$ are the order statistics (sorted values).

━━ INTERPRETATION
More robust to outliers than the regular mean. If the trimmed mean differs substantially from the mean, outliers are influencing the mean. Useful for financial returns where extreme values are common.`,

  meanCI: `95% Confidence Interval for the mean.

━━ FORMULA
$$\\bar{x} \\pm t_{\\alpha/2,\\, n-1} \\cdot \\frac{s}{\\sqrt{n}}$$
where $t_{\\alpha/2,\\, n-1}$ is the critical value of the $t$-distribution with $n-1$ degrees of freedom (for 95\\%: $\\alpha = 0.05$).

━━ INTERPRETATION
We are 95% confident the true population mean lies within this range. A narrower CI indicates a more precise estimate (driven by larger N or smaller SD). If the CI for a return variable includes 0, the mean return is not significantly different from zero.`,

  // ══════════════════════════════════════════════════════════
  // NORMALITY TESTS
  // ══════════════════════════════════════════════════════════

  ks: `Kolmogorov-Smirnov Test (Lilliefors correction) — compares the empirical CDF against a normal CDF.

━━ FORMULA
$$D = \\sup_x |F_n(x) - F_0(x)|$$
where $F_n(x)$ = empirical CDF, $F_0(x)$ = theoretical normal CDF.

━━ INTERPRETATION
$p < 0.05$ → reject the null hypothesis of normality. The data is significantly non-normal.
$p \\geq 0.05$ → no evidence against normality (does not prove normality).

━━ LIMITATIONS
Very sensitive with large $N$ — almost any dataset with $N > 200$ will show significant non-normality. For large samples, look at skewness/kurtosis and visual checks (histogram, Q-Q plot) instead.`,

  jb: `Jarque-Bera Test — based on skewness and kurtosis, using a $\\chi^2$ distribution with $df = 2$.

━━ FORMULA
$$JB = \\frac{n}{6}\\left(S^2 + \\frac{(K-3)^2}{4}\\right)$$
where $S$ = skewness, $K$ = kurtosis; compared to $\\chi^2(2)$.

━━ INTERPRETATION
$p < 0.05$ → reject normality. The data has significant skewness, excess kurtosis, or both.
This test is especially sensitive to heavy tails (common in financial data).`,

  dagostino: `D'Agostino-Pearson Omnibus Test — combines skewness and kurtosis $z$-scores into a single test.

━━ FORMULA
$$K^2 = Z_1(g_1)^2 + Z_2(g_2)^2$$
where $Z_1, Z_2$ are $z$-transforms of skewness and kurtosis; compared to $\\chi^2(2)$.

━━ INTERPRETATION
$p < 0.05$ → reject normality. More powerful than K-S for detecting departures from normality due to skewness and kurtosis. Requires $N \\geq 20$.`,

  // ══════════════════════════════════════════════════════════
  // CORRELATIONS
  // ══════════════════════════════════════════════════════════

  pearson: `Pearson's r — measures the strength and direction of the linear relationship between two variables.

━━ FORMULA
$$r = \\frac{\\sum (x_i - \\bar{x})(y_i - \\bar{y})}{\\sqrt{\\sum (x_i - \\bar{x})^2 \\cdot \\sum (y_i - \\bar{y})^2}}$$

━━ RANGE
−1 (perfect negative linear) to +1 (perfect positive linear). 0 = no linear relationship.

━━ REQUIREMENTS
• Both variables: interval or ratio scale, continuous.
• Both should be approximately normally distributed.
• Relationship should be linear (not curved).

━━ INTERPRETATION
|r| < 0.3 = weak, 0.3–0.7 = moderate, > 0.7 = strong.

━━ PORTFOLIO CONTEXT
Pearson correlation is the foundation of Modern Portfolio Theory (Markowitz). Use it for correlation matrices in portfolio optimization. If returns are non-normal, prefer Spearman.`,

  spearman: `Spearman's $\\rho$ (rho) — a rank-based correlation measuring monotonic association.

━━ FORMULA
$$\\rho = 1 - \\frac{6 \\sum d_i^2}{n(n^2 - 1)}$$
where $d_i = \\text{rank}(x_i) - \\text{rank}(y_i)$ (no-ties shortcut; ties use Pearson on ranks).

━━ RANGE
−1 to +1 (same scale as Pearson). Values are usually close to Pearson's $r$ when the relationship is linear.

━━ HOW IT WORKS
Both variables are converted to ranks, then Pearson's r is calculated on the ranks. This captures any monotonic relationship (not just linear).

━━ ADVANTAGES OVER PEARSON
• Works with ordinal data.
• Robust to outliers (extreme values don't distort ranks).
• Detects non-linear but monotonic relationships (e.g., log-like curves).

━━ COMPARING METHODS
| Criterion         | Pearson $r$         | Spearman $\\rho$     | Kendall $\\tau$      |
|:------------------:|:-------------------:|:-------------------:|:-------------------:|
| Range             | −1 to +1            | −1 to +1            | −1 to +1            |
| Typical magnitude | Largest             | ≈ Pearson           | 15–30% smaller      |
| Detects           | Linear only         | Monotonic           | Monotonic           |
| Scale required    | Interval/Ratio      | Ordinal+            | Ordinal+            |
| Outlier robust    | No                  | Yes                 | Yes                 |
| Best for          | Normal data         | Non-normal / ordinal| Small N / many ties |

⚠ A Kendall $\\tau = 0.50$ is NOT equivalent to a Pearson $r = 0.50$. Kendall values are systematically smaller — a strong Kendall correlation may be 0.5–0.7 where Pearson would show 0.7–0.9.

━━ PORTFOLIO CONTEXT
Use Spearman when returns have fat tails or when you care about whether assets move in the same direction regardless of magnitude.`,

  kendall: `Kendall's $\\tau$ (tau-b) — rank correlation based on concordant and discordant pairs.

━━ RANGE
−1 to +1, but values are systematically SMALLER than Pearson or Spearman for the same data.

Rule of thumb for conversion:
$$r \\approx \\sin\\!\\left(\\tfrac{\\pi}{2} \\cdot \\tau\\right)$$
Examples: $\\tau = 0.5 \\approx r = 0.71$, $\\tau = 0.7 \\approx r = 0.89$, $\\tau = 0.3 \\approx r = 0.45$.

━━ HOW IT WORKS
For every pair of observations, check if they agree in order (concordant) or disagree (discordant).
$$\\tau = \\frac{C - D}{\\binom{n}{2}}, \\quad \\text{corrected for ties}$$
where $C$ = concordant pairs, $D$ = discordant pairs.

━━ INTERPRETING KENDALL vs. PEARSON
| Kendall $\\tau$ | ≈ Pearson $r$ | Strength     |
|:--------------:|:-------------:|:------------:|
| 0.0–0.2        | 0.0–0.3       | Weak         |
| 0.2–0.5        | 0.3–0.7       | Moderate     |
| 0.5–0.7        | 0.7–0.9       | Strong       |
| 0.7–1.0        | 0.9–1.0       | Very strong  |

━━ ADVANTAGES
• More robust than Spearman with small samples.
• Better handling of many tied values.
• Has clearer probabilistic interpretation: $\\tau$ = (probability of concordance) − (probability of discordance).

━━ PORTFOLIO CONTEXT
Use for small-sample comparisons or stylized-fact analyses where precise rank ordering matters.`,

  pValue: `$p$-value — the probability of observing a result this extreme (or more) if the null hypothesis is true.

━━ INTERPRETATION
• $p < 0.001$: Very strong evidence against $H_0$ (highly significant).
• $p < 0.01$: Strong evidence (typically marked **).
• $p < 0.05$: Moderate evidence (typically marked *). The standard threshold.
• $p \\geq 0.05$: Insufficient evidence to reject $H_0$.

━━ COMMON MISUNDERSTANDINGS
• $p < 0.05$ does NOT mean "95% chance the effect is real." It means: "If $H_0$ were true, there's < 5% chance of seeing data this extreme."
• A non-significant $p$ does NOT prove the null hypothesis — it may mean the sample is too small.
• Always report effect sizes alongside $p$-values (e.g., Cohen's $d$, $R^2$).`,

  nPairwise: `N (pairwise) — the number of valid paired observations used in this specific correlation.

━━ DETAILS
If different variable pairs have different amounts of missing data, N can vary across the matrix. Low N for a specific pair means that correlation estimate is less reliable.`,

  significance: `** = p < 0.01 (highly significant), * = p < 0.05 (significant). Two-tailed tests.

━━ DETAILS
Stars indicate statistical significance. ** means less than 1% probability that the correlation is due to random chance. No star means p ≥ 0.05 (not significant at the conventional threshold).`,

  corrHeatmap: `Correlation Heatmap — visual summary of the correlation matrix.

━━ READING THE HEATMAP
• Blue = positive correlation (variables move together).
• Red = negative correlation (variables move in opposite directions).
• Color intensity = correlation strength. Darker = stronger.
• Diagonal is always 1.0 (each variable perfectly correlates with itself).

━━ PORTFOLIO CONTEXT
A heatmap with lots of dark blue means high positive co-movement — low diversification benefit. Look for blue-red mixtures: assets with negative or low correlations help reduce portfolio risk.`,

  // ══════════════════════════════════════════════════════════
  // REGRESSION METRICS
  // ══════════════════════════════════════════════════════════

  r: `Multiple $R$ — the correlation between observed and predicted values of the dependent variable.

━━ FORMULA
$$R = \\sqrt{R^2} = \\text{Corr}(Y, \\hat{Y})$$

Range: 0 to 1.

$R = \\sqrt{R^2}$. A high $R$ means the model's predictions closely match actual values.`,

  rSquared: `$R^2$ (Coefficient of Determination) — the proportion of variance in Y explained by the model.

━━ FORMULA
$$R^2 = 1 - \\frac{SS_{\\text{res}}}{SS_{\\text{tot}}} = 1 - \\frac{\\sum(y_i - \\hat{y}_i)^2}{\\sum(y_i - \\bar{y})^2}$$

━━ RANGE
0 to 1. $R^2 = 0.60$ means the model explains 60% of the variance in Y.

━━ INTERPRETATION
• $R^2 < 0.3$: Model explains little variance — weak fit.
• $R^2 = 0.3$–$0.7$: Moderate fit.
• $R^2 > 0.7$: Strong fit — but check for overfitting with many predictors.

━━ PORTFOLIO CONTEXT
In CAPM regression (Return ~ Market), $R^2$ measures how much of the stock's return is explained by market movements. Low $R^2$ = idiosyncratic risk dominates.`,

  adjRSquared: `Adjusted $R^2$ — $R^2$ adjusted for the number of predictors. Penalizes adding predictors that don't improve the model.

━━ FORMULA
$$R^2_{\\text{adj}} = 1 - \\frac{(1 - R^2)(n - 1)}{n - k - 1}$$
where $k$ = number of predictors.

━━ INTERPRETATION
Always $\\leq R^2$. If Adj. $R^2$ drops significantly when adding a variable, that variable doesn't add meaningful explanatory power. Use Adj. $R^2$ (not $R^2$) to compare models with different numbers of predictors.`,

  stdError: `Standard Error of the Estimate — the average distance of observed values from the regression line.

━━ FORMULA
$$SEE = \\sqrt{\\frac{\\sum(y_i - \\hat{y}_i)^2}{n - k - 1}}$$
where $k$ = number of predictors.

━━ INTERPRETATION
Smaller = better fit. Measured in the same units as Y. Represents the typical prediction error of the model.`,

  durbinWatson: `Durbin-Watson Statistic — tests for autocorrelation in regression residuals.

━━ FORMULA
$$DW = \\frac{\\sum_{t=2}^{n}(e_t - e_{t-1})^2}{\\sum_{t=1}^{n} e_t^2}$$
where $e_t$ = residual at time $t$.

━━ RANGE
0 to 4.
• $\\approx 2$: No autocorrelation (good).
• $< 1.5$: Positive autocorrelation (residuals trend together — common in time series).
• $> 2.5$: Negative autocorrelation.

━━ PORTFOLIO CONTEXT
Critical for time-series regressions. Positive autocorrelation inflates $R^2$ and makes coefficients look more significant than they are. If D-W is far from 2, consider adding lagged variables or using Newey-West standard errors.`,

  ssRegression: `Sum of Squares (Regression) — the variance explained by the model. $SS_R = \\sum (\\hat{y}_i - \\bar{y})^2$. Higher = the model captures more variance.`,

  ssResidual: `Sum of Squares (Residual) — the unexplained variance (errors). $SS_E = \\sum (y_i - \\hat{y}_i)^2$. Lower = better fit.`,

  ssTotal: `Sum of Squares (Total) — total variance in Y. $SS_T = SS_R + SS_E = \\sum (y_i - \\bar{y})^2$. $R^2 = SS_R / SS_T$.`,

  fStatistic: `$F$-statistic — tests whether the overall regression model is significant.

━━ FORMULA
$$F = \\frac{SS_R \, / \, k}{SS_E \, / \, (n - k - 1)}$$
where $k$ = number of predictors.

━━ INTERPRETATION
Tests $H_0$: all coefficients = 0 (model is useless).
$p < 0.05$ → the model explains significantly more variance than a mean-only model.
Always significant ≠ practically useful — also check $R^2$ and individual coefficients.`,

  coefficientB: `$B$ (Unstandardized Coefficient) — the predicted change in Y for a one-unit increase in X, holding all other predictors constant.

━━ INTERPRETATION
$B = 0.5$ means: for every +1 unit in X, Y increases by 0.5 units (on average). The intercept (Constant) is the predicted $Y$ when all $X = 0$.

━━ PORTFOLIO CONTEXT
In CAPM: the market coefficient $B$ is the stock's beta. $B > 1$ = more volatile than the market, $B < 1$ = less volatile.`,

  coefficientBeta: `$\\beta$ (Standardized Coefficient) — the coefficient expressed in standard deviation units.

━━ FORMULA
$$\\beta_j = B_j \\cdot \\frac{s_{X_j}}{s_Y}$$

━━ INTERPRETATION
$\\beta = 0.4$ means: a 1 standard deviation increase in X predicts a 0.4 SD increase in Y. Use $\\beta$ to compare the relative importance of predictors, regardless of their original scales. $\\beta$ for the intercept is always 0.`,

  coefficientSE: `Std. Error of $B$ — the standard error of the regression coefficient $B$.

━━ INTERPRETATION
Measures the precision of the $B$ estimate. A large SE relative to $B$ means the estimate is imprecise. $t = B / SE$ — smaller SE produces larger $t$-values.`,

  coefficientT: `$t$-statistic for a regression coefficient — tests $H_0$: $B = 0$ (the predictor has no effect).

━━ FORMULA
$$t = \\frac{B}{SE(B)}$$

━━ INTERPRETATION
$|t| > 2$ roughly corresponds to $p < 0.05$ (exact threshold depends on degrees of freedom). Larger $|t|$ = stronger evidence that this predictor matters.`,

  coefficientP: `Sig. (p-value for coefficient) — the probability that $B = 0$ given the data.

━━ INTERPRETATION
$p < 0.05$ → the coefficient is significantly different from zero → the predictor contributes to the model. $p \\geq 0.05$ → insufficient evidence that this predictor matters (consider removing it).`,

  coefficientCI: `95% Confidence Interval for B — the range within which the true coefficient likely falls.

━━ FORMULA
$$B_j \\pm t_{\\alpha/2,\\, n-k-1} \\cdot SE(B_j)$$

━━ INTERPRETATION
If the CI contains 0, the coefficient is NOT significant at the 5% level. Narrow CI = precise estimate. Wide CI = uncertain estimate (may need more data).`,

  residualsPlot: `Residuals vs. Predicted Plot — diagnostic plot for regression assumptions.

━━ HOW TO READ IT
• Good: Random scatter with no pattern → assumptions met.
• Funnel shape (wider at one end): Heteroscedasticity — variance is not constant.
• Curved pattern: Non-linear relationship — a linear model may not be appropriate.
• Clusters or trends: Autocorrelation or omitted variable.

━━ ACTION
If patterns appear, consider: transforming variables (log), adding polynomial terms, or using robust/weighted regression.`,

  // ══════════════════════════════════════════════════════════
  // FREQUENCIES
  // ══════════════════════════════════════════════════════════

  frequency: `Frequency — the count of observations falling into this category or bin.

━━ INTERPRETATION
For continuous data, values are grouped into bins. The frequency histogram visualizes this distribution. Tall bins represent densely populated value ranges.`,

  percent: `Percent — the proportion of total observations (including missing) that fall into this category.
Formula: (Frequency / Total N) × 100.`,

  validPercent: `Valid Percent — the proportion based only on non-missing observations.
Formula: (Frequency / Valid N) × 100. Differs from Percent when there are missing values.`,

  cumulativePercent: `Cumulative Percent — running total of valid percentages. Reaches 100% at the last value.

━━ INTERPRETATION
Useful for finding percentiles. The value where cumulative percent crosses 50% is approximately the median.`,

  distinctValues: `Number of unique values observed. High count suggests continuous data; low count suggests categorical data or limited resolution.`,

  // ══════════════════════════════════════════════════════════
  // CHARTS
  // ══════════════════════════════════════════════════════════

  histogram: `Histogram — shows the distribution shape by grouping values into bins. Height = frequency.

━━ WHAT TO LOOK FOR
• Shape: Symmetric, left-skewed, right-skewed, bimodal?
• Outliers: Isolated bars far from the center.
• Spread: Wide histogram = high variability, narrow = concentrated.
• Normal-like: Bell-shaped and symmetric = approximately normal.

━━ PORTFOLIO CONTEXT
Return distributions are typically bell-shaped but with fatter tails than normal (leptokurtic). Look for asymmetry — left-skewed returns indicate more crash risk.`,

  boxplot: `Boxplot — shows the five-number summary: min, Q1, median, Q3, max, plus outliers.

━━ ANATOMY
• Box: spans Q1 to Q3 (middle 50% of data = IQR).
• Line in box: Median.
• Whiskers: extend to the most extreme data point within 1.5 × IQR.
• Dots beyond whiskers: Outliers.

━━ INTERPRETATION
• Box position: Where most data lies.
• Box length: Data spread (IQR).
• Whisker asymmetry: Indicates skewness.
• Outlier count: Many dots beyond whiskers suggest heavy-tailed data.

━━ PORTFOLIO CONTEXT
Compare boxplots side-by-side to see how asset returns compare in terms of center, spread, and tail behavior.`,

  extremeValues: `The 5 lowest (and optionally 5 highest) observed values.

━━ INTERPRETATION
Extreme values may be:
• Legitimate extreme events (market crashes, earnings surprises).
• Data errors (incorrect decimal points, currency mismatches).
Always investigate extreme values before running advanced analyses. Consider whether they should be included, corrected, or excluded.`,

  // ══════════════════════════════════════════════════════════
  // T-TEST METRICS
  // ══════════════════════════════════════════════════════════

  tStatistic: `$t$-statistic — measures how many standard errors the estimate is from the null hypothesis value.

━━ FORMULA
General: $t = \\dfrac{\\text{Estimate} - H_0\\text{ value}}{\\text{Standard Error}}$
One-sample: $t = \\dfrac{\\bar{x} - \\mu_0}{s / \\sqrt{n}}$
Two-sample: $t = \\dfrac{\\bar{x}_1 - \\bar{x}_2}{SE_{\\text{diff}}}$

━━ INTERPRETATION
• $|t| > 2$ roughly corresponds to $p < 0.05$ (exact depends on $df$).
• Larger $|t|$ = stronger evidence against $H_0$.
• Sign of $t$: positive → estimate > null value; negative → estimate < null value.

━━ IN THIS APP
The $t$-statistic appears in One-Sample T, Independent T, Paired T, and Regression outputs. Always look at it together with p-value, CI, and effect size.`,

  cohensD: `Cohen's $d$ — standardized effect size measuring the magnitude of the difference.

━━ FORMULA
$$d = \\frac{|\\text{Mean Difference}|}{s}$$

━━ BENCHMARKS
• $|d| \\approx 0.2$: Small effect — statistically detectable but practically minor.
• $|d| \\approx 0.5$: Medium effect — noticeable and potentially meaningful.
• $|d| \\approx 0.8$: Large effect — substantial and practically important.

━━ WHY IT MATTERS
A significant p-value tells you an effect EXISTS but not how LARGE it is. With large N, even trivially small differences can be "significant." Cohen's d tells you whether the effect is worth caring about.

━━ PORTFOLIO CONTEXT
d = 0.2 for the difference in mean returns between two strategies means the difference is real but small — it might not justify transaction costs of switching.`,

  leveneTest: `Levene's Test — tests whether the variances of two or more groups are equal (homogeneity of variance).

━━ FORMULA
$$W = \\frac{(N-k)}{(k-1)} \\cdot \\frac{\\sum_{i=1}^{k} n_i (\\bar{Z}_{i\\cdot} - \\bar{Z}_{\\cdot\\cdot})^2}{\\sum_{i=1}^{k} \\sum_{j=1}^{n_i} (Z_{ij} - \\bar{Z}_{i\\cdot})^2}$$
where $Z_{ij} = |x_{ij} - \\text{median}(x_{i\\cdot})|$, comparing to an $F(k-1, N-k)$ distribution.

━━ HYPOTHESES
$H_0$: $\\sigma_1^2 = \\sigma_2^2$ (variances are equal)
$H_1$: $\\sigma_1^2 \\neq \\sigma_2^2$ (variances differ)

━━ INTERPRETATION
• p ≥ 0.05 → Equal variances can be assumed → use the standard (pooled) test.
• p < 0.05 → Variances are significantly different → use Welch's test (unequal variances not assumed).

━━ IN THIS APP
Levene's test is automatically calculated for Independent T and ANOVA. It determines which test row to interpret.`,

  welchT: `Welch's t-test — a variant of the independent t-test that does NOT assume equal variances.

━━ FORMULA
$$t = \\frac{\\bar{x}_1 - \\bar{x}_2}{\\sqrt{\\frac{s_1^2}{n_1} + \\frac{s_2^2}{n_2}}}, \\qquad df \\approx \\frac{\\left(\\frac{s_1^2}{n_1} + \\frac{s_2^2}{n_2}\\right)^2}{\\frac{(s_1^2/n_1)^2}{n_1-1} + \\frac{(s_2^2/n_2)^2}{n_2-1}}$$
(Satterthwaite-Welch approximation for degrees of freedom)

━━ WHEN TO USE
When Levene's test is significant (p < 0.05), meaning group variances differ significantly. Welch's test uses Satterthwaite-approximated degrees of freedom.

━━ IN THIS APP
Both results (equal and unequal variances assumed) are always shown. Check Levene's test first, then read the appropriate row.`,

  meanDifference: `Mean Difference — the difference between the sample mean and the comparison value.

━━ CONTEXT
• One-sample T: Mean − Test Value ($\\mu_0$).
• Independent T: $\\bar{x}_1 - \\bar{x}_2$.
• Paired T: Mean of paired differences.
The sign indicates direction. The CI tells you the plausible range for the true difference.`,

  // ══════════════════════════════════════════════════════════
  // ANOVA METRICS
  // ══════════════════════════════════════════════════════════

  anovaF: `$F$-statistic (ANOVA) — ratio of between-group variance to within-group variance.

━━ FORMULA
$$F = \\frac{MS_{\\text{between}}}{MS_{\\text{within}}}$$

━━ INTERPRETATION
• $F \\approx 1$: Groups are similar (between-group variance ≈ within-group variance).
• $F \\gg 1$: At least one group differs significantly.
• $p < 0.05$: Reject $H_0$ of equal means. But $F$ doesn't tell you WHICH groups differ — check post-hoc tests.`,

  etaSquared: `$\\eta^2$ (Eta-squared) — proportion of total variance explained by the grouping factor.

━━ FORMULA
$$\\eta^2 = \\frac{SS_{\\text{between}}}{SS_{\\text{total}}}$$

━━ BENCHMARKS
0.01 = small, 0.06 = medium, 0.14 = large.

━━ INTERPRETATION
$\\eta^2 = 0.10$ means 10% of the total variance in the dependent variable is attributable to group membership. Note: $\\eta^2$ tends to overestimate the population effect — use $\\omega^2$ for a less biased estimate.`,

  omegaSquared: `$\\omega^2$ (Omega-squared) — less biased estimate of effect size than $\\eta^2$.

━━ FORMULA
$$\\omega^2 = \\frac{SS_{\\text{between}} - (k-1) \\cdot MS_{\\text{within}}}{SS_{\\text{total}} + MS_{\\text{within}}}$$

━━ INTERPRETATION
Same benchmarks as $\\eta^2$ (0.01 small, 0.06 medium, 0.14 large). $\\omega^2$ adjusts for the number of groups and is preferred in research reports.`,

  bonferroni: `Bonferroni Post-Hoc Test — pairwise group comparisons with adjusted $p$-values.

━━ HOW IT WORKS
After a significant ANOVA $F$-test, Bonferroni compares every pair of groups and adjusts the $p$-values upward to control for multiple testing.

━━ FORMULA
$$p_{\\text{adj}} = \\min\\!\\left(p_{\\text{raw}} \\times \\binom{k}{2},\\; 1\\right)$$
where $k$ = number of groups, $\\binom{k}{2}$ = number of pairwise comparisons.

━━ INTERPRETATION
If adjusted $p < 0.05$ for a specific pair → those two groups differ significantly. Bonferroni is conservative — it may miss some real differences (low power) but protects against false positives.`,

  // ══════════════════════════════════════════════════════════
  // CHI-SQUARE / CROSSTABS
  // ══════════════════════════════════════════════════════════

  chiSquared: `Pearson $\\chi^2$ (Chi-Square) — tests whether two categorical variables are independent.

━━ FORMULA
$$\\chi^2 = \\sum \\frac{(O_i - E_i)^2}{E_i}$$
$df = (r - 1)(c - 1)$

━━ INTERPRETATION
• $p < 0.05$ → The variables are associated (not independent).
• $p \\geq 0.05$ → No significant association found.
Large $\\chi^2$ values indicate strong deviations from what would be expected if variables were independent.

━━ REQUIREMENTS
Expected frequency $\\geq 5$ in at least 80% of cells. Otherwise, results may be unreliable.`,

  likelihoodRatio: `Likelihood Ratio Test — alternative to Pearson $\\chi^2$ for testing independence.

━━ FORMULA
$$G^2 = 2 \\sum O_i \\ln\!\\left(\\frac{O_i}{E_i}\\right)$$

━━ WHEN TO USE
More appropriate than Pearson $\\chi^2$ when expected frequencies are small. More accurate for tables with many cells or sparse data.`,

  cramersV: `Cramér's $V$ — effect size for the $\\chi^2$ test of association. Works for any table size.

━━ FORMULA
$$V = \\sqrt{\\frac{\\chi^2}{n \\cdot (\\min(r, c) - 1)}}$$
where $r$ = rows, $c$ = columns.

━━ RANGE
0 (no association) to 1 (perfect association).

━━ BENCHMARKS
0.1 = small, 0.3 = medium, 0.5 = large.

━━ WHEN TO USE
Use Cramér's V for tables larger than 2×2. For 2×2 tables, Phi is equivalent.`,

  phi: `Phi ($\\varphi$) coefficient — effect size for 2×2 contingency tables.

━━ FORMULA
$$\\varphi = \\sqrt{\\frac{\\chi^2}{n}}$$

━━ RANGE
$-1$ to $+1$ (like Pearson $r$). Equivalent to Pearson correlation between two dichotomous variables. For tables larger than 2×2, use Cramér's $V$ instead.`,

  adjResidual: `Adjusted Standardized Residual — indicates which cells deviate significantly from expected frequencies.

━━ FORMULA
$$d_{ij} = \\frac{O_{ij} - E_{ij}}{\\sqrt{E_{ij}(1 - p_{i\\cdot})(1 - p_{\\cdot j})}}$$
where $p_{i\\cdot} = R_i/N$, $p_{\\cdot j} = C_j/N$.

━━ INTERPRETATION
• |Value| > 1.96: This cell is significantly different from what would be expected under independence (p < 0.05).
• |Value| > 2.58: Very significant (p < 0.01).
• Positive: Cell is over-represented. Negative: Under-represented.
Use adjusted residuals to identify WHERE the association lies, not just whether one exists.`,

  // ══════════════════════════════════════════════════════════
  // PARTIAL CORRELATION
  // ══════════════════════════════════════════════════════════

  partialCorr: `Partial Correlation — the correlation between two variables after removing the linear effect of one or more control variables.

━━ FORMULA
$$r_{XY \\cdot Z} = \\frac{r_{XY} - r_{XZ} \\cdot r_{YZ}}{\\sqrt{(1 - r_{XZ}^2)(1 - r_{YZ}^2)}}$$
(first-order partial; higher-order partials involve recursive application or matrix inversion)

━━ INTERPRETATION
• If partial ≈ zero-order: the control variable has little effect on the relationship.
• If partial < zero-order: part of the original correlation was confounded.
• If partial ≈ 0: the original relationship was entirely due to the control variable (spurious).

━━ IN THIS APP
The last selected variable is treated as the control. All other selected variables are correlated with each other while controlling for it.`,

  zeroOrderCorr: `Zero-Order (Bivariate) Correlation — the standard Pearson correlation without controlling for any variables.

━━ COMPARISON
Compare zero-order correlations with partial correlations to see how much of the original relationship is explained by the control variable. Large differences indicate confounding.`,

  // ══════════════════════════════════════════════════════════
  // LOGISTIC REGRESSION
  // ══════════════════════════════════════════════════════════

  logisticRegressionGuide: `Logistic Regression models the probability of a binary outcome (0/1) as a function of one or more predictor variables.

━━ WHEN TO USE
• The dependent variable is binary (e.g., up/down, default/no-default, buy/sell).
• You want to estimate the probability of an event occurring.
• Predictors may be continuous, ordinal, or categorical.

━━ MODEL
The logistic function (sigmoid) maps linear predictors to probabilities:
$$P(Y=1 \\mid X) = \\frac{1}{1 + e^{-(\\beta_0 + \\beta_1 X_1 + \\dots + \\beta_k X_k)}}$$

The logit (log-odds):
$$\\ln\\!\\left(\\frac{P}{1-P}\\right) = \\beta_0 + \\beta_1 X_1 + \\dots + \\beta_k X_k$$

━━ KEY METRICS
• Odds Ratio ($e^{\\beta}$): For a one-unit increase in $X$, the odds of $Y=1$ multiply by $e^{\\beta}$.
• Log-Likelihood & Deviance: Overall model fit. Compare with the null model.
• Pseudo-$R^2$ (Nagelkerke / McFadden): Analogous to $R^2$ in linear regression.
• Classification Table: How well the model classifies cases (sensitivity, specificity, accuracy).
• Wald Test: Tests each predictor's significance ($z = \\beta / SE$).
• Hosmer-Lemeshow Test: Goodness-of-fit across deciles of predicted probability.

━━ DATA REQUIREMENTS
• Dependent variable: binary (exactly 2 values).
• No perfect multicollinearity among predictors.
• Ratio of events to predictors: at least 10–20 events per predictor variable.
• N ≥ 100 generally recommended.

━━ HOW TO USE IN THIS APP
1. Select "Logistic" from Analyze → Regression.
2. The first variable = binary dependent variable.
3. All other variables = predictors.
4. Click ▶ Run. Output shows coefficients, odds ratios, Wald tests, and model fit.

━━ PORTFOLIO CONTEXT
Use to predict probability of events: market regime (bull/bear), stock default, earnings beat/miss. Combine with feature engineering (momentum, volatility) for alpha signals.

━━ COMMON PITFALLS
• If groups are heavily imbalanced (e.g., 95%/5%), use balanced weighting or adjust the classification threshold.
• Outliers in predictors can distort estimates — check leverage and influence diagnostics.
• Logistic regression assumes linearity of the logit, not of the raw probabilities.`,

  logitOddsRatio: `Odds Ratio ($e^{\\beta}$) — the multiplicative change in odds of $Y=1$ for a one-unit increase in the predictor.

━━ FORMULA
$$OR_j = e^{\\beta_j}$$

━━ INTERPRETATION
• OR = 1.0: No effect.
• OR > 1.0: Higher odds of the event. OR = 2.5 means 150% higher odds.
• OR < 1.0: Lower odds. OR = 0.5 means 50% lower odds.
• Confidence interval: If the 95% CI includes 1.0, the effect is not significant.`,

  logitPseudoR2: `Pseudo-$R^2$ — measures how well the logistic model explains the outcome compared to a null (intercept-only) model.

━━ FORMULA
$$R^2_{\\text{McF}} = 1 - \\frac{\\ln L_{\\text{model}}}{\\ln L_{\\text{null}}}$$

━━ VARIANTS
• McFadden: $1 - \\frac{\\text{LL}_{\\text{model}}}{\\text{LL}_{\\text{null}}}$. Values > 0.2 indicate good fit.
• Nagelkerke: Scaled to range 0–1. Most commonly reported.
• Cox & Snell: Has a maximum < 1, less intuitive.`,

  logitClassification: `Classification Table — shows predicted vs. observed outcomes.

━━ METRICS
• Sensitivity (True Positive Rate): % of actual positives correctly predicted.
• Specificity (True Negative Rate): % of actual negatives correctly predicted.
• Overall Accuracy: % of all cases correctly classified.
• Default threshold: 0.5 (can be adjusted for cost-sensitive applications).`,

  // ══════════════════════════════════════════════════════════
  // POLYNOMIAL REGRESSION
  // ══════════════════════════════════════════════════════════

  polynomialRegressionGuide: `Polynomial Regression fits a curvilinear relationship by adding polynomial terms (squared, cubic, etc.) of the predictor.

━━ WHEN TO USE
• The scatterplot shows a curved (non-linear) relationship.
• Pearson correlation is low but the relationship is clearly visible.
• You want to model diminishing returns, U-shapes, or S-curves mathematically.

━━ MODEL
$$Y = \\beta_0 + \\beta_1 X + \\beta_2 X^2 + \\beta_3 X^3 + \\dots + \\beta_d X^d + \\varepsilon$$
where $d$ = polynomial degree (2 = quadratic, 3 = cubic, etc.).

━━ KEY METRICS
• $R^2$ and Adjusted $R^2$: Compare across polynomial degrees — use the degree where Adj. $R^2$ peaks.
• F-test for highest term: Tests whether adding the next degree significantly improves fit.
• AIC / BIC: Lower = better model. Penalizes complexity to prevent overfitting.
• Residuals plot: Should show random scatter (no remaining pattern).

━━ DATA REQUIREMENTS
• Continuous dependent and independent variables.
• N ≥ 15 per polynomial degree.
• Avoid high degrees ($d > 4$) — risk of severe overfitting.
• Center the predictor ($X - \\bar{X}$) to reduce multicollinearity between polynomial terms.

━━ HOW TO USE IN THIS APP
1. Select "Polynomial" from Analyze → Regression.
2. First variable = dependent, second = independent.
3. Choose the polynomial degree (default: 2 = quadratic).
4. Click ▶ Run. Output shows coefficients, fit statistics, and curve overlaid on scatter.

━━ PORTFOLIO CONTEXT
Use to model non-linear relationships: risk-return curves, volatility smiles, convexity in bond pricing, diminishing diversification benefit as # assets increases.

━━ COMMON PITFALLS
• Higher degree ≠ better model. A degree-10 polynomial perfectly fits 11 points but predicts terribly.
• Polynomial models extrapolate wildly outside the data range.
• Consider alternative non-linear models (log, exponential, spline) if the theory suggests a specific functional form.`,

  polyDegree: `Polynomial Degree ($d$) — the highest power of the predictor in the model.

━━ TYPICAL VALUES
• $d = 2$ (Quadratic): U-shape or inverted-U. Most common.
• $d = 3$ (Cubic): S-shape or inflection point.
• $d = 4+$: Rarely used; high overfitting risk.`,

  // ══════════════════════════════════════════════════════════
  // COVARIANCE MATRIX
  // ══════════════════════════════════════════════════════════

  covarianceGuide: `The Covariance Matrix shows the joint variability between each pair of variables. Unlike correlation, covariance is NOT standardized — it depends on the scale of the variables.

━━ WHEN TO USE
• Portfolio optimization (Markowitz): The variance-covariance matrix is the core input.
• Risk decomposition: Covariance tells you how much one asset contributes to portfolio variance.
• When you need the raw scale (e.g., dollar-returns, not standardized returns).

━━ FORMULA
$$\\text{Cov}(X, Y) = \\frac{\\sum_{i=1}^{n} (x_i - \\bar{x})(y_i - \\bar{y})}{n - 1}$$

Relationship to correlation: $r_{XY} = \\frac{\\text{Cov}(X,Y)}{s_X \\cdot s_Y}$

━━ INTERPRETING RESULTS
• Positive covariance: Variables tend to move in the same direction.
• Negative covariance: Variables tend to move in opposite directions.
• Zero covariance: No linear co-movement.
• Diagonal: Variance of each variable ($\\text{Cov}(X, X) = \\text{Var}(X) = s_X^2$).
• Scale-dependent: Cov(X,Y) depends on the units of X and Y. Use correlation for standardized comparison.

━━ PORTFOLIO VARIANCE
For a portfolio with weights $w$:
$$\\sigma_p^2 = \\mathbf{w}^T \\boldsymbol{\\Sigma} \\mathbf{w}$$
where $\\boldsymbol{\\Sigma}$ is the covariance matrix. This is the fundamental formula in Modern Portfolio Theory.

━━ HOW TO USE IN THIS APP
1. Select "Covariance" from Analyze → Correlate.
2. Select 2+ numeric variables.
3. Click ▶ Run. Output shows the covariance matrix with variances on diagonal.

━━ COMMON PITFALLS
• Covariance matrices can be non-positive-definite with missing data or more variables than observations — this causes optimization to fail.
• Short estimation windows produce unstable covariances. Use shrinkage estimators (Ledoit-Wolf) for better out-of-sample performance.`,

  covValue: `Covariance $\\text{Cov}(X, Y)$ — the average product of deviations from the mean for two variables.

━━ SIGN
• Positive: Above-mean values of X tend to come with above-mean values of Y.
• Negative: Above-mean X tends to come with below-mean Y.
• Magnitude depends on the units — not directly comparable across variable pairs with different scales.

━━ RELATION TO CORRELATION
$r = \\text{Cov}(X,Y) / (s_X \\cdot s_Y)$. Correlation is the "standardized covariance."`,

  // ══════════════════════════════════════════════════════════
  // CROSS-CORRELATION (CCF)
  // ══════════════════════════════════════════════════════════

  crossCorrelationGuide: `Cross-Correlation (CCF) measures the correlation between two time series at different time lags. It answers: "Does series X at time $t$ correlate with series Y at time $t + k$?"

━━ WHEN TO USE
• Identify lead-lag relationships between assets or economic indicators.
• Does the S&P 500 lead the DAX by a few trading days?
• Does a macro indicator (VIX, yield curve) predict future returns?

━━ FORMULA
$$CCF(k) = \\frac{\\sum_{t=1}^{N-k} (x_t - \\bar{x})(y_{t+k} - \\bar{y})}{\\sqrt{\\sum(x_t - \\bar{x})^2 \\cdot \\sum(y_t - \\bar{y})^2}}$$
where $k$ = lag (positive: X leads Y, negative: Y leads X).

━━ INTERPRETING RESULTS
• The CCF plot shows correlation at each lag (typically ±20 lags).
• Dashed lines = 95% confidence bounds ($\\pm 1.96 / \\sqrt{N}$).
• Peaks outside the bounds indicate significant lead-lag relationships.
• Lag 0 = ordinary contemporaneous correlation.

━━ DATA REQUIREMENTS
• Both series must be stationary (constant mean and variance over time). Differencing may be needed.
• Equally spaced time intervals.
• N ≥ 50 for reliable lag estimation.

━━ HOW TO USE IN THIS APP
1. Select "Cross-Correlation" from Analyze → Correlate.
2. Select exactly 2 time series variables.
3. Set maximum lag (default: 20).
4. Click ▶ Run. Output shows the CCF plot and a table of significant lags.

━━ PORTFOLIO CONTEXT
Lead-lag relationships are central to pairs trading and momentum strategies. If asset A consistently leads asset B by $k$ periods, this may be exploitable. But beware: such relationships are often unstable and may be artifacts of time zone differences or market microstructure.

━━ COMMON PITFALLS
• Spurious cross-correlations arise from shared trends. Always test with detrended / differenced data.
• High frequency: Lead-lag may reflect market microstructure (bid-ask bounce), not predictability.
• Multiple testing: With 40 lags tested, ~2 will appear significant by chance alone.`,

  ccfLag: `Lag $k$ — the time displacement between the two series.

━━ INTERPRETATION
• $k > 0$: X at time $t$ is compared with Y at $t + k$ → X leads Y.
• $k < 0$: Y leads X.
• $k = 0$: Contemporaneous (same-time) correlation.`,

  ccfCoeff: `Cross-Correlation Coefficient at lag $k$ — the Pearson correlation between $X_t$ and $Y_{t+k}$.

━━ RANGE
−1 to +1 (same as regular Pearson correlation).

━━ SIGNIFICANCE
Values outside $\\pm 1.96 / \\sqrt{N}$ are statistically significant at the 5% level.`,

  // ══════════════════════════════════════════════════════════
  // MANOVA
  // ══════════════════════════════════════════════════════════

  manovaGuide: `MANOVA (Multivariate Analysis of Variance) tests whether group means differ on multiple dependent variables simultaneously.

━━ WHEN TO USE
• You have 2+ continuous dependent variables and 1+ categorical factor.
• Example: Do growth, value, and momentum stocks differ on BOTH return AND volatility?
• When running separate ANOVAs would inflate Type I error.

━━ WHY NOT JUST MULTIPLE ANOVAs?
• MANOVA controls for correlations between DVs — it's more powerful when DVs are correlated.
• It controls the family-wise error rate (running 5 separate ANOVAs at $\\alpha = 0.05$ gives overall $\\alpha \\approx 0.23$).
• It can detect patterns across variables that individual ANOVAs miss.

━━ TEST STATISTICS
| Statistic         | Description                                    | Best When                    |
|:------------------:|:----------------------------------------------:|:----------------------------:|
| Pillai's Trace    | Most robust to violations                       | Small N, unequal groups      |
| Wilks' Lambda     | Most common (SPSS default)                      | ≥ 3 groups, large N         |
| Hotelling's Trace | Most powerful with 2 groups                     | 2 groups only               |
| Roy's Largest Root| Most powerful but least robust                  | One dominant dimension       |

━━ ASSUMPTIONS
• Multivariate normality of DVs within each group.
• Homogeneity of variance-covariance matrices (Box's M test).
• No severe multicollinearity among DVs.
• Independent observations.

━━ HOW TO USE IN THIS APP
1. Select "MANOVA" from Analyze → Compare Means.
2. Select 2+ numeric dependent variables, then 1 grouping variable.
3. The last selected variable is treated as the factor (group).
4. Click ▶ Run. Output shows multivariate tests, univariate ANOVAs, and optional post-hoc comparisons.

━━ PORTFOLIO CONTEXT
Use to test whether portfolio categories (sector, style, region) differ on multiple risk-return metrics simultaneously.`,

  pillaisTrace: `Pillai's Trace — the most robust MANOVA test statistic.

━━ FORMULA
$$V = \\sum_{i=1}^{s} \\frac{\\lambda_i}{1 + \\lambda_i}$$
where $\\lambda_i$ are eigenvalues of $\\mathbf{H}\\mathbf{E}^{-1}$.

━━ RANGE
0 to 1. Larger values → stronger group separation.

━━ WHEN TO USE
Preferred when assumptions are violated (non-normal data, unequal group sizes, unequal covariance matrices).`,

  wilksLambda: `Wilks' Lambda ($\\Lambda$) — the most commonly used MANOVA test statistic.

━━ FORMULA
$$\\Lambda = \\prod_{i=1}^{s} \\frac{1}{1 + \\lambda_i} = \\frac{|\\mathbf{E}|}{|\\mathbf{H} + \\mathbf{E}|}$$

━━ RANGE
0 to 1. SMALLER values = stronger group effect (opposite of Pillai).

━━ INTERPRETATION
$\\Lambda = 1$: No group differences. $\\Lambda \\approx 0$: Groups are completely separated on the DVs.`,

  // ══════════════════════════════════════════════════════════
  // CLUSTER ANALYSIS
  // ══════════════════════════════════════════════════════════

  clusterAnalysisGuide: `Cluster Analysis groups observations into clusters so that members within a cluster are more similar to each other than to members of other clusters.

━━ METHODS
• K-Means: Assigns N observations to K clusters by minimizing within-cluster sum of squares. Fast, scales well. Requires specifying K upfront.
• Hierarchical (Agglomerative): Starts with each observation as its own cluster and merges. Produces a dendrogram. No need to prespecify K.
• Ward's Method: Hierarchical variant that minimizes within-cluster variance at each merge. Tends to produce compact, equal-sized clusters.

━━ WHEN TO USE
• Identify natural groupings in returns, risk profiles, or factor exposures.
• Market regime identification (cluster months by volatility + returns).
• Peer group construction (cluster stocks by fundamentals).

━━ KEY CONCEPTS
• Distance metric: Euclidean (most common), Manhattan, Mahalanobis.
• Linkage (hierarchical): Single (nearest neighbor), Complete (farthest), Average, Ward's.
• K selection: Elbow method (plot within-cluster SS vs. K), Silhouette score, Gap statistic.

━━ DATA REQUIREMENTS
• All variables must be numeric and usually standardized (z-score or min-max).
• No extreme outliers (especially for K-Means, which is sensitive to outliers).
• N should be at least 10× the number of clusters.

━━ HOW TO USE IN THIS APP
1. Select "Cluster Analysis" from Analyze → Classify.
2. Select 2+ numeric variables.
3. Choose method (K-Means or Hierarchical) and number of clusters.
4. Click ▶ Run. Output shows cluster assignments, centroids, and a scatter/dendrogram visualization.

━━ PORTFOLIO CONTEXT
• Cluster assets by risk factor exposure for regime-aware allocation.
• Build diversified portfolios by selecting one asset from each cluster.
• Detect market regimes by clustering time windows on volatility + correlation.

━━ COMMON PITFALLS
• K-Means is sensitive to initialization — run multiple times (the app uses k-means++).
• Clusters are always found even in purely random data — validate with silhouette scores.
• Standardize variables before clustering, otherwise variables with larger scales dominate.`,

  silhouetteScore: `Silhouette Score — measures how similar each observation is to its own cluster vs. the nearest other cluster.

━━ FORMULA
$$s(i) = \\frac{b(i) - a(i)}{\\max\\{a(i),\\, b(i)\\}}$$
where $a(i)$ = average distance to all points in the same cluster, $b(i)$ = average distance to the nearest other cluster.

━━ RANGE
−1 to +1.
• +1: Observation is well-matched to its own cluster and poorly matched to neighbors.
• 0: Observation is on the boundary between clusters.
• −1: Observation may be assigned to the wrong cluster.

━━ AVERAGE SILHOUETTE
Mean silhouette across all observations. > 0.5 = good clustering, > 0.7 = strong structure.`,

  // ══════════════════════════════════════════════════════════
  // DISCRIMINANT ANALYSIS
  // ══════════════════════════════════════════════════════════

  discriminantAnalysisGuide: `Linear Discriminant Analysis (LDA) finds linear combinations of variables that best separate known groups. Used for both classification and dimension reduction.

━━ WHEN TO USE
• You have a categorical dependent variable (group membership) and continuous predictors.
• Goal: Predict group membership or understand which variables best discriminate.
• Example: Which financial ratios best distinguish distressed from healthy firms?

━━ MODEL
LDA finds discriminant functions:
$$D = w_1 X_1 + w_2 X_2 + \\dots + w_k X_k$$
that maximize the ratio of between-group variance to within-group variance.

Number of functions = min(# groups − 1, # predictors).

━━ KEY OUTPUTS
• Discriminant Function Coefficients: The weights ($w_i$) for each predictor.
• Eigenvalues: Proportion of variance explained by each discriminant function.
• Wilks' Lambda: Significance test. Small $\\Lambda$ → good discrimination.
• Classification Results: Accuracy table (predicted vs. actual group membership).
• Structure Matrix: Correlations between predictors and discriminant functions (for interpretation).

━━ ASSUMPTIONS
• Multivariate normality within each group.
• Equal covariance matrices across groups (Box's M test).
• No perfect multicollinearity.

━━ HOW TO USE IN THIS APP
1. Select "Discriminant" from Analyze → Classify.
2. Select 2+ numeric predictors, then 1 grouping variable.
3. The last variable is the group variable.
4. Click ▶ Run. Output shows functions, classification accuracy, and a scatter of discriminant scores.

━━ PORTFOLIO CONTEXT
Predict market regimes, classify stocks into risk categories, or score firms by default probability.

━━ LDA vs. LOGISTIC REGRESSION
• LDA assumes multivariate normality — logistic regression does not.
• LDA handles 3+ groups naturally — logistic requires multinomial extension.
• LDA and logistic often give similar results in practice. Use logistic when assumptions are violated.`,

  // ══════════════════════════════════════════════════════════
  // CANONICAL CORRELATION
  // ══════════════════════════════════════════════════════════

  canonicalCorrelationGuide: `Canonical Correlation Analysis (CCA) finds the maximum correlation between two SETS of variables — a multivariate generalization of Pearson $r$.

━━ WHEN TO USE
• You have two groups of variables (e.g., risk metrics vs. return metrics) and want to understand their overall relationship.
• More general than regression (multiple predictors → one DV) or MANOVA (one factor → multiple DVs).

━━ HOW IT WORKS
CCA finds pairs of linear combinations (canonical variates):
$$U = a_1 X_1 + a_2 X_2 + \\dots \\quad \\text{and} \\quad V = b_1 Y_1 + b_2 Y_2 + \\dots$$
such that $\\text{Corr}(U, V)$ is maximized. Subsequent pairs are orthogonal to previous ones.

━━ KEY OUTPUTS
• Canonical Correlations ($R_c$): The correlation for each canonical variate pair. First is largest.
• Wilks' Lambda: Tests whether canonical correlations are significant.
• Canonical Weights: How much each original variable contributes to its canonical variate.
• Redundancy Index: % of variance in one set explained by the other set's canonical variate.

━━ DATA REQUIREMENTS
• At least 2 variables in each set.
• All variables continuous (interval/ratio).
• N ≥ 20 × (total number of variables).
• Multivariate normality for significance tests.

━━ HOW TO USE IN THIS APP
1. Select "Canonical Corr." from Analyze → Correlate.
2. Select 4+ variables. Assign to Set 1 and Set 2 in the options panel.
3. Click ▶ Run. Output shows canonical correlations, variates, and redundancy analysis.

━━ PORTFOLIO CONTEXT
• Examine the relationship between fundamental metrics (P/E, P/B, ROE) and risk metrics (volatility, beta, drawdown).
• Understand how macro indicators (GDP, rates, inflation) jointly relate to portfolio returns.`,

  // ══════════════════════════════════════════════════════════
  // MULTIDIMENSIONAL SCALING (MDS)
  // ══════════════════════════════════════════════════════════

  mdsGuide: `Multidimensional Scaling (MDS) creates a low-dimensional map (2D or 3D) where distances between points approximate the dissimilarities between observations.

━━ WHEN TO USE
• Visualize high-dimensional data in 2 or 3 dimensions.
• Understand "proximity" between assets, sectors, or time periods.
• When PCA is too restrictive (assumes linear relationships).

━━ TYPES
• Classical (Metric) MDS: Preserves ratio of distances. Equivalent to PCA on a distance matrix.
• Non-Metric MDS: Preserves only the RANK order of distances. More flexible for ordinal data.

━━ KEY OUTPUTS
• Coordinate plot: Each observation as a point in 2D/3D. Nearby points = similar.
• Stress value: Measures how well the low-dimensional representation fits the original distances.
  — Stress < 0.05: Excellent.
  — Stress < 0.10: Good.
  — Stress < 0.20: Acceptable.
  — Stress > 0.20: Poor — the map is misleading.
• Shepard diagram: Plots original distances vs. reproduced distances. Points should fall on a line.

━━ DATA REQUIREMENTS
• A distance/dissimilarity matrix (computed from numeric variables).
• N ≥ 10. More dimensions needed for more objects.

━━ HOW TO USE IN THIS APP
1. Select "MDS" from Analyze → Dimension Reduction.
2. Select 3+ numeric variables.
3. Choose dimensions (default: 2) and distance metric.
4. Click ▶ Run. Output shows the 2D/3D coordinate plot and stress diagnostics.

━━ PORTFOLIO CONTEXT
• Map assets by return similarity — nearby points are substitutable.
• Visualize regime changes by mapping rolling windows.
• Identify clusters of similar assets for diversification.

━━ MDS vs. PCA
• PCA: Linear projection, preserves maximum variance. Fast, interpretable axes.
• MDS: Preserves distances/dissimilarities. Can handle non-linear structures. Axes are not directly interpretable.
• Use PCA when you want interpretable components. Use MDS when you want a visual proximity map.`,

  mdsStress: `Stress — goodness-of-fit measure for MDS. Lower = better.

━━ FORMULA
$$\\text{Stress} = \\sqrt{\\frac{\\sum (d_{ij} - \\hat{d}_{ij})^2}{\\sum d_{ij}^2}}$$
where $d_{ij}$ = original distance, $\\hat{d}_{ij}$ = reproduced distance in the map.

━━ BENCHMARKS
< 0.05 excellent, < 0.10 good, < 0.20 acceptable, > 0.20 poor.`,
};
