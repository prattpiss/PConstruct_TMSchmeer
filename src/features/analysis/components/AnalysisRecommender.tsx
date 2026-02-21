/* ============================================================
   ANALYSIS RECOMMENDER — Smart test recommendations
   ============================================================
   Analyzes selected variables and recommends appropriate
   statistical tests based on:
     — Number and types of variables
     — Sample size (N)
     — Scale levels (continuous, ordinal, nominal)
     — Distribution shape (skewness, kurtosis)
     — Variance equality across groups (when applicable)

   Renders as a collapsible panel inside the variable selector.

   Usage:
     <AnalysisRecommender
       variables={selectedColumns}
       activeMethodId="independent-t"
     />
   ============================================================ */

import { type FC, useState, useMemo, useCallback } from 'react';
import { createPortal } from 'react-dom';

/* ── Types ──────────────────────────────────────────────────── */

export interface RecommenderVariable {
  id: string;
  label: string;
  values: number[];
}

interface Recommendation {
  methodId: string;
  label: string;
  reason: string;
  fit: 'excellent' | 'good' | 'possible' | 'caution';
  priority: number;
}

interface AssumptionCheck {
  label: string;
  status: 'pass' | 'warn' | 'fail';
  detail: string;
  alternative?: string;
}

interface Props {
  variables: RecommenderVariable[];
  activeMethodId: string | null;
  className?: string;
}

/* ── Statistical helpers ──────────────────────────────────── */

function getValidValues(vals: number[]): number[] {
  return vals.filter(v => !isNaN(v) && isFinite(v));
}

function mean(arr: number[]): number {
  return arr.reduce((a, b) => a + b, 0) / arr.length;
}

function stdDev(arr: number[]): number {
  const m = mean(arr);
  return Math.sqrt(arr.reduce((s, v) => s + (v - m) ** 2, 0) / (arr.length - 1));
}

function skewness(arr: number[]): number {
  const n = arr.length;
  if (n < 3) return 0;
  const m = mean(arr);
  const s = stdDev(arr);
  if (s === 0) return 0;
  const sum3 = arr.reduce((acc, v) => acc + ((v - m) / s) ** 3, 0);
  return (n / ((n - 1) * (n - 2))) * sum3;
}

function kurtosisExcess(arr: number[]): number {
  const n = arr.length;
  if (n < 4) return 0;
  const m = mean(arr);
  const s = stdDev(arr);
  if (s === 0) return 0;
  const sum4 = arr.reduce((acc, v) => acc + ((v - m) / s) ** 4, 0);
  const k = ((n * (n + 1)) / ((n - 1) * (n - 2) * (n - 3))) * sum4;
  const correction = (3 * (n - 1) ** 2) / ((n - 2) * (n - 3));
  return k - correction;
}

/** Rough normality check via skewness + kurtosis */
function isApproxNormal(arr: number[]): { normal: boolean; skew: number; kurt: number } {
  const sk = skewness(arr);
  const ku = kurtosisExcess(arr);
  const n = arr.length;
  const seSk = Math.sqrt((6 * n * (n - 1)) / ((n - 2) * (n + 1) * (n + 3)));
  const normal = Math.abs(sk) < 2 * seSk && Math.abs(ku) < 4;
  return { normal, skew: sk, kurt: ku };
}

/** Count distinct values */
function countDistinct(arr: number[]): number {
  return new Set(arr).size;
}

/** Rough scale level detection */
function detectScale(vals: number[]): 'continuous' | 'ordinal' | 'nominal' {
  const valid = getValidValues(vals);
  const distinct = countDistinct(valid);
  if (distinct <= 2) return 'nominal';
  if (distinct <= 10 && valid.every(v => Number.isInteger(v))) return 'ordinal';
  return 'continuous';
}

/** Simple Levene's test approximation (absolute deviations from median) */
function leveneApprox(groups: number[][]): { fStat: number; significant: boolean } {
  const allMedians = groups.map(g => {
    const sorted = [...g].sort((a, b) => a - b);
    return sorted[Math.floor(sorted.length / 2)];
  });
  const deviations = groups.map((g, gi) => g.map(v => Math.abs(v - allMedians[gi])));
  const allDevs = deviations.flat();
  const grandMean = mean(allDevs);
  const k = groups.length;
  const N = allDevs.length;
  
  const groupMeans = deviations.map(d => mean(d));
  const ssBetween = deviations.reduce((ss, d, gi) => ss + d.length * (groupMeans[gi] - grandMean) ** 2, 0);
  const ssWithin = deviations.reduce((ss, d, gi) => ss + d.reduce((s, v) => s + (v - groupMeans[gi]) ** 2, 0), 0);
  
  const msBetween = ssBetween / (k - 1);
  const msWithin = ssWithin / (N - k);
  const fStat = msWithin > 0 ? msBetween / msWithin : 0;
  
  // Rough critical F at α=0.05, df1=k-1, df2=N-k
  const significant = fStat > 3.0;
  return { fStat, significant };
}

/* ── Recommendation engine ────────────────────────────────── */

function generateRecommendations(vars: RecommenderVariable[]): Recommendation[] {
  const recs: Recommendation[] = [];
  const nVars = vars.length;
  if (nVars === 0) return recs;

  const scales = vars.map(v => detectScale(getValidValues(v.values)));
  const sizes = vars.map(v => getValidValues(v.values).length);
  const minN = Math.min(...sizes);

  const allContinuous = scales.every(s => s === 'continuous');
  const hasCategorical = scales.some(s => s === 'nominal' || s === 'ordinal');
  const firstContinuous = scales[0] === 'continuous';

  // 1 variable
  if (nVars >= 1) {
    recs.push({
      methodId: 'descriptives', label: 'Descriptives',
      reason: 'Always a good starting point — summarize distribution shape, spread, and center.',
      fit: 'excellent', priority: 10,
    });
    recs.push({
      methodId: 'frequencies', label: 'Frequencies',
      reason: 'See how values are distributed (works for continuous and categorical data).',
      fit: 'good', priority: 8,
    });
    if (firstContinuous) {
      recs.push({
        methodId: 'explore', label: 'Explore',
        reason: 'Normality tests, boxplots, outlier detection — essential before parametric tests.',
        fit: 'excellent', priority: 9,
      });
      recs.push({
        methodId: 'onesample-t', label: 'One-Sample T-Test',
        reason: 'Test if the mean differs from a specific value (e.g., is mean return ≠ 0?).',
        fit: minN >= 30 ? 'excellent' : minN >= 10 ? 'good' : 'possible', priority: 7,
      });
    }
  }

  // 2 variables
  if (nVars >= 2) {
    if (allContinuous) {
      recs.push({
        methodId: 'bivariate', label: 'Bivariate Correlation',
        reason: `${nVars} continuous variables — measure linear/monotonic association.`,
        fit: minN >= 30 ? 'excellent' : 'good', priority: 9,
      });
      recs.push({
        methodId: 'linear', label: 'Linear Regression',
        reason: `Model ${vars[0].label} as dependent, predicted by the other variable(s).`,
        fit: minN >= 15 * (nVars - 1) ? 'excellent' : minN >= 10 ? 'good' : 'caution', priority: 8,
      });
    }

    if (firstContinuous && scales.length >= 2) {
      const groupVar = vars[1];
      const groupVals = getValidValues(groupVar.values);
      const distinctGroups = countDistinct(groupVals);

      if (distinctGroups === 2) {
        recs.push({
          methodId: 'independent-t', label: 'Independent T-Test',
          reason: `2 groups detected in ${groupVar.label} — compare ${vars[0].label} means.`,
          fit: minN >= 20 ? 'excellent' : 'good', priority: 9,
        });
        recs.push({
          methodId: 'mann-whitney', label: 'Mann-Whitney U',
          reason: `Nonparametric alternative — use if ${vars[0].label} is not normally distributed.`,
          fit: 'good', priority: 7,
        });
      }
      if (distinctGroups >= 3) {
        recs.push({
          methodId: 'oneway-anova', label: 'One-Way ANOVA',
          reason: `${distinctGroups} groups in ${groupVar.label} — compare ${vars[0].label} means across groups.`,
          fit: minN >= 20 ? 'excellent' : 'good', priority: 9,
        });
        recs.push({
          methodId: 'kruskal', label: 'Kruskal-Wallis H',
          reason: `Nonparametric alternative to ANOVA — use if normality is violated.`,
          fit: 'good', priority: 7,
        });
      }

      if (scales[1] === 'nominal' || distinctGroups <= 10) {
        recs.push({
          methodId: 'crosstabs', label: 'Crosstabs (Chi-Square)',
          reason: `Test association between categorical variables (${groupVar.label}).`,
          fit: hasCategorical ? 'excellent' : 'possible', priority: hasCategorical ? 8 : 4,
        });
      }
    }
  }

  // 2+ continuous: covariance & cross-correlation
  if (nVars >= 2 && allContinuous) {
    recs.push({
      methodId: 'covariance', label: 'Covariance Matrix',
      reason: 'Compute variance-covariance matrix — key input for portfolio optimization and risk modeling.',
      fit: minN >= 30 ? 'excellent' : 'good', priority: 7,
    });
    if (nVars === 2) {
      recs.push({
        methodId: 'cross-corr', label: 'Cross-Correlation (CCF)',
        reason: `Time-lagged correlation between ${vars[0].label} and ${vars[1].label} — reveal lead/lag relationships.`,
        fit: minN >= 50 ? 'excellent' : minN >= 30 ? 'good' : 'caution', priority: 6,
      });
    }
    recs.push({
      methodId: 'polynomial', label: 'Polynomial Regression',
      reason: `Fit a curvilinear relationship between ${vars[0].label} and ${vars[1]?.label ?? 'predictor'}.`,
      fit: minN >= 20 ? 'good' : 'possible', priority: 5,
    });
  }

  // 2+ vars with binary DV: logistic regression
  if (nVars >= 2 && firstContinuous) {
    const depVals = getValidValues(vars[0].values);
    const depDistinct = countDistinct(depVals);
    if (depDistinct === 2) {
      recs.push({
        methodId: 'logistic', label: 'Logistic Regression',
        reason: `${vars[0].label} is binary — model probability as a function of ${nVars - 1} predictor(s).`,
        fit: minN >= 50 ? 'excellent' : minN >= 20 ? 'good' : 'caution', priority: 8,
      });
    }
  }

  // 3+ variables
  if (nVars >= 3) {
    if (allContinuous) {
      recs.push({
        methodId: 'partial', label: 'Partial Correlation',
        reason: `Control for ${vars[nVars - 1].label} to see if the remaining correlations are genuine.`,
        fit: minN >= 20 ? 'excellent' : 'good', priority: 8,
      });
      recs.push({
        methodId: 'pca', label: 'PCA',
        reason: `${nVars} continuous variables — reduce dimensionality and identify main variance components.`,
        fit: minN >= 5 * nVars ? 'excellent' : minN >= 3 * nVars ? 'good' : 'caution', priority: 7,
      });
      recs.push({
        methodId: 'factor', label: 'Factor Analysis',
        reason: 'Identify latent factors behind the observed correlations — EFA with Varimax rotation.',
        fit: minN >= 5 * nVars ? 'excellent' : 'good', priority: 6,
      });
      recs.push({
        methodId: 'cluster', label: 'Cluster Analysis',
        reason: `Group ${minN} observations into clusters based on ${nVars} variables (K-Means).`,
        fit: minN >= 30 ? 'excellent' : minN >= 10 ? 'good' : 'caution', priority: 6,
      });
      recs.push({
        methodId: 'mds', label: 'MDS',
        reason: 'Map observations into 2D space based on inter-variable distances — visual pattern discovery.',
        fit: minN >= 10 ? 'good' : 'possible', priority: 5,
      });
    }

    // MANOVA / Discriminant: if last var is categorical grouping
    if (allContinuous || (firstContinuous && hasCategorical)) {
      const lastVar = vars[nVars - 1];
      const lastVals = getValidValues(lastVar.values);
      const lastDistinct = countDistinct(lastVals);
      if (lastDistinct >= 2 && lastDistinct <= 10) {
        if (nVars >= 3) {
          recs.push({
            methodId: 'manova', label: 'MANOVA',
            reason: `${nVars - 1} DVs by ${lastVar.label} (${lastDistinct} groups) — multivariate ANOVA.`,
            fit: minN >= 20 * (nVars - 1) ? 'excellent' : minN >= 10 ? 'good' : 'caution', priority: 7,
          });
          recs.push({
            methodId: 'discriminant', label: 'Discriminant Analysis',
            reason: `Classify observations into ${lastDistinct} groups based on ${nVars - 1} predictors.`,
            fit: minN >= 20 * lastDistinct ? 'excellent' : 'good', priority: 6,
          });
        }
      }
    }
  }

  // 4+ continuous: canonical correlation
  if (nVars >= 4 && allContinuous) {
    recs.push({
      methodId: 'canonical', label: 'Canonical Correlation',
      reason: 'Find maximum correlations between two sets of variables (first half vs. second half).',
      fit: minN >= 10 * nVars ? 'excellent' : 'good', priority: 5,
    });
  }

  // Paired T — if exactly 2 or 4 variables
  if (nVars >= 2 && nVars % 2 === 0 && allContinuous) {
    recs.push({
      methodId: 'paired-t', label: 'Paired T-Test',
      reason: `${nVars / 2} pair(s) — test if there is a systematic difference between paired measures.`,
      fit: minN >= 20 ? 'good' : 'possible', priority: 6,
    });
  }

  // Sort by priority desc
  recs.sort((a, b) => b.priority - a.priority);
  return recs;
}

/** Check assumptions for the active method */
function checkAssumptions(
  methodId: string,
  vars: RecommenderVariable[],
): AssumptionCheck[] {
  const checks: AssumptionCheck[] = [];
  if (vars.length === 0) return checks;

  const firstValid = getValidValues(vars[0].values);
  const n = firstValid.length;

  // Sample size
  checks.push({
    label: 'Sample Size',
    status: n >= 30 ? 'pass' : n >= 10 ? 'warn' : 'fail',
    detail: `N = ${n}. ${n >= 30 ? 'Sufficient for most parametric tests (CLT applies).' : n >= 10 ? 'Borderline — results may lack power.' : 'Very small sample — consider nonparametric tests.'}`,
    alternative: n < 10 ? 'With N < 10, prefer nonparametric methods (Mann-Whitney, Kruskal-Wallis, Spearman).' : undefined,
  });

  // Normality (for parametric tests)
  const parametricMethods = ['onesample-t', 'independent-t', 'paired-t', 'oneway-anova', 'linear', 'bivariate', 'manova', 'logistic', 'polynomial', 'canonical', 'discriminant'];
  if (parametricMethods.includes(methodId) && firstValid.length >= 3) {
    const norm = isApproxNormal(firstValid);
    checks.push({
      label: 'Normality',
      status: norm.normal ? 'pass' : n >= 30 ? 'warn' : 'fail',
      detail: `Skewness = ${norm.skew.toFixed(2)}, Excess Kurtosis = ${norm.kurt.toFixed(2)}. ${norm.normal ? 'Distribution is approximately normal.' : n >= 30 ? 'Non-normal, but CLT applies (N ≥ 30) — proceed with caution.' : 'Distribution is not normal and N is small — parametric test unreliable.'}`,
      alternative: !norm.normal ? getParametricAlternative(methodId) : undefined,
    });
  }

  // Equal variances (for independent t, ANOVA)
  if ((methodId === 'independent-t' || methodId === 'oneway-anova') && vars.length >= 2) {
    const groupVar = vars[1];
    const groupVals = getValidValues(groupVar.values);
    const testVals = firstValid;

    // Build groups
    const groups: Map<number, number[]> = new Map();
    for (let i = 0; i < Math.min(testVals.length, groupVals.length); i++) {
      const g = groupVals[i];
      if (isNaN(g)) continue;
      if (!groups.has(g)) groups.set(g, []);
      groups.get(g)!.push(testVals[i]);
    }

    if (groups.size >= 2) {
      const groupArrays = [...groups.values()];
      const levene = leveneApprox(groupArrays);
      checks.push({
        label: 'Equal Variances (Levene)',
        status: levene.significant ? 'fail' : 'pass',
        detail: levene.significant
          ? `Variances appear significantly different (F ≈ ${levene.fStat.toFixed(2)}) — use Welch's test.`
          : `Variances appear approximately equal (F ≈ ${levene.fStat.toFixed(2)}).`,
        alternative: levene.significant
          ? methodId === 'independent-t'
            ? 'Use the Welch (unequal variances) row in the t-test output.'
            : 'Use Welch\'s ANOVA or Kruskal-Wallis H test instead.'
          : undefined,
      });

      // Group sizes
      const groupSizes = groupArrays.map(g => g.length);
      const minGroup = Math.min(...groupSizes);
      const maxGroup = Math.max(...groupSizes);
      const ratio = maxGroup / Math.max(minGroup, 1);
      checks.push({
        label: 'Balanced Groups',
        status: ratio <= 1.5 ? 'pass' : ratio <= 3 ? 'warn' : 'fail',
        detail: `Group sizes: ${groupSizes.join(', ')}. ${ratio <= 1.5 ? 'Well balanced.' : `Ratio ${ratio.toFixed(1)}:1 — unbalanced groups reduce power.`}`,
      });
    }
  }

  // Scale level
  const scale = detectScale(firstValid);
  const requiresContinuous = ['onesample-t', 'independent-t', 'paired-t', 'oneway-anova', 'linear', 'bivariate', 'partial', 'pca', 'factor', 'mds', 'cluster', 'covariance', 'cross-corr', 'polynomial', 'canonical'];
  if (requiresContinuous.includes(methodId)) {
    checks.push({
      label: 'Scale Level',
      status: scale === 'continuous' ? 'pass' : scale === 'ordinal' ? 'warn' : 'fail',
      detail: `Detected: ${scale}. ${scale === 'continuous' ? 'Interval/ratio scale — suitable for this test.' : scale === 'ordinal' ? 'Ordinal data — consider a rank-based nonparametric test.' : 'Nominal data — this test requires continuous data.'}`,
      alternative: scale !== 'continuous' ? getParametricAlternative(methodId) : undefined,
    });
  }

  return checks;
}

function getParametricAlternative(methodId: string): string {
  const map: Record<string, string> = {
    'onesample-t': 'Use Wilcoxon signed-rank test (not yet implemented) or bootstrapping.',
    'independent-t': 'Use Mann-Whitney U (Analyze → Nonparametric Tests).',
    'paired-t': 'Use Wilcoxon signed-rank test for paired data.',
    'oneway-anova': 'Use Kruskal-Wallis H (Analyze → Nonparametric Tests).',
    'linear': 'Consider rank regression or robust regression methods.',
    'bivariate': 'Use Spearman rank correlation instead of Pearson.',
    'manova': 'Consider Kruskal-Wallis for each DV separately.',
    'logistic': 'Logistic regression is robust to non-normality of predictors.',
    'polynomial': 'Check residual distribution — consider data transformation.',
    'canonical': 'CCA is sensitive to multivariate outliers — check Mahalanobis distance.',
    'discriminant': 'Use logistic regression as a more robust classification alternative.',
  };
  return map[methodId] ?? 'Consider a nonparametric alternative.';
}

/* ── Fit badge colors ──────────────────────────────────────── */

const FIT_LABELS: Record<string, string> = {
  excellent: 'Excellent fit',
  good: 'Good fit',
  possible: 'Possible',
  caution: 'Use with caution',
};

/* ── Component ────────────────────────────────────────────── */

/** Shared content renderer used in both inline panel and popup modal */
const RecommenderContent: FC<{
  assumptions: AssumptionCheck[];
  recommendations: Recommendation[];
}> = ({ assumptions, recommendations }) => (
  <>
    {/* Assumption checks for active method */}
    {assumptions.length > 0 && (
      <div className="analysis-recommender__section">
        <div className="analysis-recommender__section-title">Assumption Checks</div>
        <div className="analysis-recommender__checks">
          {assumptions.map((check, i) => (
            <div key={i} className={`analysis-recommender__check analysis-recommender__check--${check.status}`}>
              <span className="analysis-recommender__check-indicator" />
              <div className="analysis-recommender__check-content">
                <span className="analysis-recommender__check-label">{check.label}</span>
                <span className="analysis-recommender__check-detail">{check.detail}</span>
                {check.alternative && (
                  <span className="analysis-recommender__check-alt">{check.alternative}</span>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    )}

    {/* Recommended methods */}
    <div className="analysis-recommender__section">
      <div className="analysis-recommender__section-title">Recommended Analyses</div>
      <div className="analysis-recommender__list">
        {recommendations.map((rec, i) => (
          <div key={i} className={`analysis-recommender__item analysis-recommender__item--${rec.fit}`}>
            <div className="analysis-recommender__item-header">
              <span className="analysis-recommender__item-label">{rec.label}</span>
              <span className={`analysis-recommender__fit-badge analysis-recommender__fit-badge--${rec.fit}`}>
                {FIT_LABELS[rec.fit]}
              </span>
            </div>
            <span className="analysis-recommender__item-reason">{rec.reason}</span>
          </div>
        ))}
      </div>
    </div>
  </>
);

export const AnalysisRecommender: FC<Props> = ({ variables, activeMethodId, className }) => {
  const [expanded, setExpanded] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const toggle = useCallback(() => setExpanded(v => !v), []);
  const openModal = useCallback(() => {
    setShowModal(true);
  }, []);
  const closeModal = useCallback(() => setShowModal(false), []);

  const recommendations = useMemo(() => generateRecommendations(variables), [variables]);
  const assumptions = useMemo(
    () => activeMethodId ? checkAssumptions(activeMethodId, variables) : [],
    [activeMethodId, variables],
  );

  // Auto-expand when recommendations appear for the first time
  const [prevRecCount, setPrevRecCount] = useState(recommendations.length);
  if (prevRecCount !== recommendations.length) {
    setPrevRecCount(recommendations.length);
    if (prevRecCount === 0 && recommendations.length > 0) {
      setExpanded(true);
    }
  }

  const hasVars = variables.length > 0;

  return (
    <>
      <div className={`analysis-recommender ${!hasVars ? 'analysis-recommender--empty' : ''} ${className ?? ''}`}>
        {/* Collapsible header — always visible */}
        <button
          className="analysis-recommender__header"
          onClick={hasVars ? toggle : undefined}
          type="button"
          aria-expanded={hasVars ? expanded : false}
          style={!hasVars ? { cursor: 'default' } : undefined}
        >
          <span className="analysis-recommender__header-marker" />
          <span className="analysis-recommender__header-title">
            Analysis Recommendations
          </span>
          <span className="analysis-recommender__header-count">
            {recommendations.length}
          </span>
          {hasVars && (
            <>
              {/* Open-in-popup button */}
              <span
                className="analysis-recommender__popup-btn"
                onClick={(e) => { e.stopPropagation(); openModal(); }}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.stopPropagation(); openModal(); } }}
                title="Open recommendations in popup"
              >
                {'\u2197'}
              </span>
              <span className={`analysis-recommender__chevron ${expanded ? 'analysis-recommender__chevron--open' : ''}`}>
                {'\u25B8'}
              </span>
            </>
          )}
        </button>

        {!hasVars && (
          <div className="analysis-recommender__empty-hint">
            Variablen auswählen, um Empfehlungen zu erhalten
          </div>
        )}

        {hasVars && expanded && (
          <div className="analysis-recommender__body">
            <RecommenderContent assumptions={assumptions} recommendations={recommendations} />
          </div>
        )}
      </div>

      {/* ── Modal / Popup ── */}
      {showModal && createPortal(
        <div className="analysis-recommender-modal__backdrop" onClick={closeModal}>
          <div className="analysis-recommender-modal" onClick={(e) => e.stopPropagation()}>
            <div className="analysis-recommender-modal__header">
              <span className="analysis-recommender-modal__title">Analysis Recommendations</span>
              <span className="analysis-recommender__header-count">{recommendations.length}</span>
              <button className="analysis-recommender-modal__close" onClick={closeModal} title="Close">{'\u2715'}</button>
            </div>
            <div className="analysis-recommender-modal__body">
              <RecommenderContent assumptions={assumptions} recommendations={recommendations} />
            </div>
          </div>
        </div>,
        document.body,
      )}
    </>
  );
};
