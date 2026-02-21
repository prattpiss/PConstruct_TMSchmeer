/* ============================================================
   ANALYSIS DASHBOARD VIEW - SPSS-Inspired Redesign
   ============================================================
   Core workflow mirrors IBM SPSS Statistics:
     1) Data Editor (Data View + Variable View)
     2) Analyze menu -> Dialog with dual-list variable selector
     3) Output Viewer accumulates results

   Layout:
     Left sidebar  -> Analyze menu (SPSS-style method tree)
     Center        -> Data Editor OR Output Viewer (toggle)
     Right panel   -> SPSS-style dual-list variable selector
   ============================================================ */

import { type FC, type ReactNode, useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useAnalysisData, type DataFrequency } from './hooks/useAnalysisData';
import { computeDescriptive, computeBoxplot, generateDescriptiveCode, type DescriptiveResult, type BoxplotData } from './engine/descriptiveStats';
import { computeFrequencies, generateFrequenciesCode } from './engine/frequenciesEngine';
import { computeCorrelation, generateCorrelationCode, type CorrelationMethod } from './engine/correlationEngine';
import { computeExplore, generateExploreCode } from './engine/exploreEngine';
import { computeRegression, generateRegressionCode } from './engine/regressionEngine';
import { computeOneSampleT, generateOneSampleTCode } from './engine/tTestEngine';
import { computeIndependentT, generateIndependentTCode } from './engine/independentTTestEngine';
import { computeOneWayAnova, generateOneWayAnovaCode } from './engine/anovaEngine';
import { computeCrosstabs, generateCrosstabsCode } from './engine/crosstabsEngine';
import { computePartialCorrelation, generatePartialCorrelationCode } from './engine/partialCorrelationEngine';
import { computePairedT, generatePairedTCode } from './engine/pairedTTestEngine';
import { computeMannWhitney, generateMannWhitneyCode } from './engine/mannWhitneyEngine';
import { computeKruskalWallis, generateKruskalWallisCode } from './engine/kruskalWallisEngine';
import { computeLogisticRegression } from './engine/logisticRegressionEngine';
import { computePolynomialRegression } from './engine/polynomialRegressionEngine';
import { computeCovarianceMatrix } from './engine/covarianceEngine';
import { computeCrossCorrelation } from './engine/crossCorrelationEngine';
import { computeManova } from './engine/manovaEngine';
import { computeClusterAnalysis } from './engine/clusterEngine';
import { computeDiscriminantAnalysis } from './engine/discriminantEngine';
import { computeCanonicalCorrelation } from './engine/canonicalCorrelationEngine';
import { computeMds } from './engine/mdsEngine';
import { computePca } from './engine/pcaEngine';
import { computeFactorAnalysis } from './engine/factorAnalysisEngine';
import { mergeSelectedVariables, type FillStrategy, FILL_STRATEGY_LABELS } from './engine/crossDatasetMerge';
import { DescriptiveStatsPanel } from './components/DescriptiveStatsPanel';
import { FrequenciesPanel } from './components/FrequenciesPanel';
import { CorrelationPanel } from './components/CorrelationPanel';
import { ExplorePanel } from './components/ExplorePanel';
import { RegressionPanel } from './components/RegressionPanel';
import { OneSampleTPanel } from './components/OneSampleTPanel';
import { IndependentTPanel } from './components/IndependentTPanel';
import { AnovaPanel } from './components/AnovaPanel';
import { CrosstabsPanel } from './components/CrosstabsPanel';
import { PartialCorrelationPanel } from './components/PartialCorrelationPanel';
import { PairedTPanel } from './components/PairedTPanel';
import { MannWhitneyPanel } from './components/MannWhitneyPanel';
import { KruskalWallisPanel } from './components/KruskalWallisPanel';
import { LogisticRegressionPanel } from './components/LogisticRegressionPanel';
import { PolynomialRegressionPanel } from './components/PolynomialRegressionPanel';
import { CovariancePanel } from './components/CovariancePanel';
import { CrossCorrelationPanel } from './components/CrossCorrelationPanel';
import { ManovaPanel } from './components/ManovaPanel';
import { ClusterAnalysisPanel } from './components/ClusterAnalysisPanel';
import { DiscriminantPanel } from './components/DiscriminantPanel';
import { CanonicalCorrelationPanel } from './components/CanonicalCorrelationPanel';
import { MdsPanel } from './components/MdsPanel';
import { PcaPanel } from './components/PcaPanel';
import { FactorAnalysisPanel } from './components/FactorAnalysisPanel';
import { CrossDatasetVariableSelector } from './components/CrossDatasetVariableSelector';
import { makeVarKey, type VariableKey } from './variableKey';
import { DataEditor } from './components/DataEditor';
import { OutputViewer, type OutputBlock } from './components/OutputViewer';
import { DatasetQuickOverview } from './components/DatasetQuickOverview';
import { DataMappingInspector } from './components/DataMappingInspector';
import { ImportDataDialog } from './components/ImportDataDialog';
import { InfoTip, STAT_INFO } from './components/InfoTip';
import { StatGlossary } from './components/StatGlossary';
import { AnalysisRecommender, type RecommenderVariable } from './components/AnalysisRecommender';
import { getEconHierarchy, getEconToolById } from '../economics/econToolsRegistry';
import { getEconHelpText } from '../economics/econHelpContent';
import { runEconTool } from '../economics/econEngineDispatcher';
import { estimateBruteForceCombs } from '../economics/engine/portfolioOptimierung';
import { EconomicsPanel } from '../economics/components/EconomicsPanel';
import type { EconToolResult } from '../economics/types';
import {
  useSavedAnalysesStore,
  generateAnalysisName,
  generateStatAnalysisName,
  generateSessionName,
  deriveCategory,
  deriveCategoryFromMethod,
  type SavedAnalysis,
} from '../../stores/savedAnalyses/savedAnalysesStore';
import { useResultsStore, generateResultName } from '../../stores/results/resultsStore';
import type { ExportedResult } from '../../stores/results/resultsStore';
import './AnalysisDashboardView.css';

// ── Extract stat result data from React element props for save/load ──
function extractStatData(content: ReactNode): { methodId: string; statResults: unknown; statExtraData?: unknown } | null {
  if (!content || typeof content !== 'object') return null;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const el = content as React.ReactElement<any>;
  if (!el || !el.type || !el.props) return null;

  if (el.type === DescriptiveStatsPanel) return { methodId: 'descriptives', statResults: el.props.results, statExtraData: el.props.boxplotData };
  if (el.type === FrequenciesPanel) return { methodId: 'frequencies', statResults: el.props.results };
  if (el.type === ExplorePanel) return { methodId: 'explore', statResults: el.props.results };
  if (el.type === CorrelationPanel) return { methodId: 'bivariate', statResults: el.props.result };
  if (el.type === RegressionPanel) return { methodId: 'linear', statResults: el.props.result };
  if (el.type === OneSampleTPanel) return { methodId: 'onesample-t', statResults: el.props.result };
  if (el.type === IndependentTPanel) return { methodId: 'independent-t', statResults: el.props.result };
  if (el.type === AnovaPanel) return { methodId: 'oneway-anova', statResults: el.props.result };
  if (el.type === CrosstabsPanel) return { methodId: 'crosstabs', statResults: el.props.result };
  if (el.type === PartialCorrelationPanel) return { methodId: 'partial', statResults: el.props.result };
  if (el.type === PairedTPanel) return { methodId: 'paired-t', statResults: el.props.result };
  if (el.type === MannWhitneyPanel) return { methodId: 'mann-whitney', statResults: el.props.result };
  if (el.type === KruskalWallisPanel) return { methodId: 'kruskal', statResults: el.props.result };
  if (el.type === LogisticRegressionPanel) return { methodId: 'logistic', statResults: el.props.result };
  if (el.type === PolynomialRegressionPanel) return { methodId: 'polynomial', statResults: el.props.result };
  if (el.type === CovariancePanel) return { methodId: 'covariance', statResults: el.props.result };
  if (el.type === CrossCorrelationPanel) return { methodId: 'cross-corr', statResults: el.props.result };
  if (el.type === ManovaPanel) return { methodId: 'manova', statResults: el.props.result };
  if (el.type === ClusterAnalysisPanel) return { methodId: 'cluster', statResults: el.props.result };
  if (el.type === DiscriminantPanel) return { methodId: 'discriminant', statResults: el.props.result };
  if (el.type === CanonicalCorrelationPanel) return { methodId: 'canonical', statResults: el.props.result };
  if (el.type === MdsPanel) return { methodId: 'mds', statResults: el.props.result };
  if (el.type === PcaPanel) return { methodId: 'pca', statResults: el.props.result };
  if (el.type === FactorAnalysisPanel) return { methodId: 'factor', statResults: el.props.result };

  return null;
}

// ── Render stat panel from saved data ──
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function renderStatPanel(methodId: string, statResults: any, statExtraData?: any): ReactNode {
  switch (methodId) {
    case 'descriptives':    return <DescriptiveStatsPanel results={statResults} boxplotData={statExtraData} />;
    case 'frequencies':     return <FrequenciesPanel results={statResults} />;
    case 'explore':         return <ExplorePanel results={statResults} />;
    case 'bivariate':       return <CorrelationPanel result={statResults} />;
    case 'linear':          return <RegressionPanel result={statResults} />;
    case 'onesample-t':     return <OneSampleTPanel result={statResults} />;
    case 'independent-t':   return <IndependentTPanel result={statResults} />;
    case 'oneway-anova':    return <AnovaPanel result={statResults} />;
    case 'crosstabs':       return <CrosstabsPanel result={statResults} />;
    case 'partial':         return <PartialCorrelationPanel result={statResults} />;
    case 'paired-t':        return <PairedTPanel result={statResults} />;
    case 'mann-whitney':    return <MannWhitneyPanel result={statResults} />;
    case 'kruskal':         return <KruskalWallisPanel result={statResults} />;
    case 'logistic':        return <LogisticRegressionPanel result={statResults} />;
    case 'polynomial':      return <PolynomialRegressionPanel result={statResults} />;
    case 'covariance':      return <CovariancePanel result={statResults} />;
    case 'cross-corr':      return <CrossCorrelationPanel result={statResults} />;
    case 'manova':          return <ManovaPanel result={statResults} />;
    case 'cluster':         return <ClusterAnalysisPanel result={statResults} />;
    case 'discriminant':    return <DiscriminantPanel result={statResults} />;
    case 'canonical':       return <CanonicalCorrelationPanel result={statResults} />;
    case 'mds':             return <MdsPanel result={statResults} />;
    case 'pca':             return <PcaPanel result={statResults} />;
    case 'factor':          return <FactorAnalysisPanel result={statResults} />;
    default:                return <div style={{ padding: '1rem', color: 'var(--text-secondary)' }}>Unbekannte Methode: {methodId}</div>;
  }
}

// -- Workflow Modes --

type CenterView = 'data-editor' | 'output';

// Analysis method tree (like SPSS Analyze menu)
interface AnalysisMethod {
  id: string;
  label: string;
  icon: string;
  category: string;
  description: string;
  enabled: boolean;
  minVars: number;
}

// Map analysis method IDs to their guide keys in STAT_INFO
const METHOD_GUIDE_MAP: Record<string, string> = {
  'descriptives':  'descriptivesGuide',
  'frequencies':   'frequenciesGuide',
  'explore':       'exploreGuide',
  'crosstabs':     'crosstabsGuide',
  'bivariate':     'correlationGuide',
  'partial':       'partialCorrGuide',
  'linear':        'regressionGuide',
  'logistic':      'logisticRegressionGuide',
  'polynomial':    'polynomialRegressionGuide',
  'onesample-t':   'oneSampleTGuide',
  'independent-t': 'independentTGuide',
  'paired-t':      'pairedTGuide',
  'oneway-anova':  'anovaGuide',
  'manova':        'manovaGuide',
  'mann-whitney':  'mannWhitneyGuide',
  'kruskal':       'kruskalWallisGuide',
  'welch-t':       'welchTGuide',
  'welch-anova':   'welchAnovaGuide',
  'covariance':    'covarianceGuide',
  'cross-corr':    'crossCorrelationGuide',
  'pca':           'pcaGuide',
  'factor':        'factorAnalysisGuide',
  'cluster':       'clusterAnalysisGuide',
  'discriminant':  'discriminantAnalysisGuide',
  'canonical':     'canonicalCorrelationGuide',
  'mds':           'mdsGuide',
  'multivariate':  'multivariateOverviewGuide',
  'assumptions':   'assumptionCheckGuide',
};

const ANALYSIS_METHODS: AnalysisMethod[] = [
  // Descriptive Statistics
  { id: 'descriptives',  label: 'Descriptives',    icon: '\u03a3', category: 'Descriptive Statistics', description: 'Mean, Std. Dev., Min, Max, Skewness, Kurtosis', enabled: true,  minVars: 1 },
  { id: 'frequencies',   label: 'Frequencies',     icon: 'f',      category: 'Descriptive Statistics', description: 'Frequency tables, histograms, percentiles',     enabled: true,  minVars: 1 },
  { id: 'explore',       label: 'Explore',         icon: 'E',      category: 'Descriptive Statistics', description: 'Boxplots, normality tests, extreme values',     enabled: true,  minVars: 1 },
  { id: 'crosstabs',     label: 'Crosstabs',       icon: '\u2a2f', category: 'Descriptive Statistics', description: 'Cross-tabulation, Chi-square tests',            enabled: true,  minVars: 2 },
  // Correlations
  { id: 'bivariate',     label: 'Bivariate',       icon: 'r',      category: 'Correlate',              description: 'Pearson, Spearman, Kendall correlations',       enabled: true,  minVars: 2 },
  { id: 'partial',       label: 'Partial',         icon: 'rp',     category: 'Correlate',              description: 'Partial correlation controlling for variables',  enabled: true,  minVars: 3 },
  { id: 'covariance',    label: 'Covariance',      icon: 'Cov',    category: 'Correlate',              description: 'Covariance matrix (unstandardized)',            enabled: true,  minVars: 2 },
  { id: 'cross-corr',    label: 'Cross-Correlation',icon:'CCF',    category: 'Correlate',              description: 'Time-lagged cross-correlation (CCF)',           enabled: true,  minVars: 2 },
  // Regression
  { id: 'linear',        label: 'Linear',          icon: '\u03b2', category: 'Regression',             description: 'OLS regression (1st var = dependent)',          enabled: true,  minVars: 2 },
  { id: 'logistic',      label: 'Logistic',        icon: 'L',      category: 'Regression',             description: 'Binary logistic regression',                    enabled: true,  minVars: 2 },
  { id: 'polynomial',    label: 'Polynomial',      icon: 'x\u207F', category: 'Regression',            description: 'Polynomial / curvilinear regression',           enabled: true,  minVars: 2 },
  // Means Comparison
  { id: 'onesample-t',   label: 'One-Sample T',    icon: 't',      category: 'Compare Means',          description: 'One-sample t-test against a value',             enabled: true,  minVars: 1 },
  { id: 'independent-t', label: 'Independent T',   icon: 't\u2082',category: 'Compare Means',          description: 'Independent samples t-test (1st=test, 2nd=group)', enabled: true,  minVars: 2 },
  { id: 'paired-t',      label: 'Paired Samples',  icon: 't\u2194',category: 'Compare Means',          description: 'Paired-samples t-test (variables paired in order)', enabled: true,  minVars: 2 },
  { id: 'oneway-anova',  label: 'One-Way ANOVA',   icon: 'F',      category: 'Compare Means',          description: 'One-way ANOVA (1st=dependent, 2nd=factor)',     enabled: true,  minVars: 2 },
  { id: 'manova',        label: 'MANOVA',          icon: 'M',      category: 'Compare Means',          description: 'Multivariate ANOVA (multiple DVs)',             enabled: true,  minVars: 3 },
  // Nonparametric
  { id: 'mann-whitney',  label: 'Mann-Whitney U',  icon: 'U',      category: 'Nonparametric Tests',    description: 'Mann-Whitney U test (1st=test, 2nd=group)',     enabled: true,  minVars: 2 },
  { id: 'kruskal',       label: 'Kruskal-Wallis',  icon: 'H',      category: 'Nonparametric Tests',    description: 'Kruskal-Wallis H test (1st=dependent, 2nd=factor)', enabled: true,  minVars: 2 },
  // Dimension Reduction & Multivariate
  { id: 'pca',           label: 'PCA',             icon: 'PC',     category: 'Dimension Reduction',    description: 'Principal Component Analysis',                  enabled: true,  minVars: 3 },
  { id: 'factor',        label: 'Factor Analysis', icon: 'FA',     category: 'Dimension Reduction',    description: 'Exploratory Factor Analysis (EFA)',             enabled: true,  minVars: 3 },
  { id: 'cluster',       label: 'Cluster Analysis',icon: 'CL',     category: 'Classify',               description: 'K-Means & Hierarchical clustering',            enabled: true,  minVars: 2 },
  { id: 'discriminant',  label: 'Discriminant',    icon: 'DA',     category: 'Classify',               description: 'Linear Discriminant Analysis (LDA)',            enabled: true,  minVars: 3 },
  { id: 'canonical',     label: 'Canonical Corr.', icon: 'Rc',     category: 'Correlate',              description: 'Canonical correlation analysis',                enabled: true,  minVars: 4 },
  { id: 'mds',           label: 'MDS',             icon: '\u25ce', category: 'Dimension Reduction',    description: 'Multidimensional Scaling (2D/3D)',              enabled: true,  minVars: 3 },
];

// -- Main Component --

export const AnalysisDashboardView: FC = () => {
  // State
  const [centerView, setCenterView] = useState<CenterView>('data-editor');
  const [primaryDatasetId, setPrimaryDatasetId] = useState<string | null>(null);
  const [selectedVarKeys, setSelectedVarKeys] = useState<Set<VariableKey>>(new Set());
  const [outputBlocks, setOutputBlocks] = useState<OutputBlock[]>([]);
  const [activeMethodId, setActiveMethodId] = useState<string | null>(null);
  const [analyzeMenuExpanded, setAnalyzeMenuExpanded] = useState<Set<string>>(new Set(['Descriptive Statistics', 'Correlate', 'Regression', 'Compare Means', 'Nonparametric Tests']));
  const [fillStrategy, setFillStrategy] = useState<FillStrategy>('forward-fill');
  const [showMappingInspector, setShowMappingInspector] = useState(false);
  const [showImportDialog, setShowImportDialog] = useState(false);
  const [frequencyFilter, setFrequencyFilter] = useState<string>('');
  const blockCounter = useRef(0);

  // ── Map block ID → raw EconToolResult for save/load ──
  const econBlockData = useRef<Map<string, {
    result: EconToolResult;
    toolId: string;
    toolLabelDe: string;
    params: Record<string, unknown>;
    datasetName: string;
    variables: string[];
    category: string;
    subcategoryDe: string;
  }>>(new Map());

  const saveAnalysis = useSavedAnalysesStore(s => s.saveAnalysis);
  const saveSession = useSavedAnalysesStore(s => s.saveSession);
  const pendingLoad = useSavedAnalysesStore(s => s.pendingLoad);
  const consumeLoad = useSavedAnalysesStore(s => s.consumeLoad);
  const [saveToast, setSaveToast] = useState<string | null>(null);

  // ── Results export (store selectors — callback moved below selectedColumns) ──
  const addResult = useResultsStore(s => s.addResult);
  const downloadResultAsCsv = useResultsStore(s => s.downloadResultAsCsv);

  // ── Economics tool state ──
  const [econMenuExpanded, setEconMenuExpanded] = useState(false);
  const [econExpandedCats, setEconExpandedCats] = useState<Set<string>>(new Set());
  const [selectedEconToolId, setSelectedEconToolId] = useState<string | null>(null);
  const [econParams, setEconParams] = useState<Record<string, unknown>>({});
  const [econRunning, setEconRunning] = useState(false);
  const [econElapsed, setEconElapsed] = useState(0);

  const econHierarchy = useMemo(() => getEconHierarchy(), []);
  const selectedEconTool = useMemo(
    () => selectedEconToolId ? getEconToolById(selectedEconToolId) ?? null : null,
    [selectedEconToolId],
  );

  // ── Brute Force live estimation (must be after selectedEconTool) ──
  const bruteForceEstimate = useMemo(() => {
    if (!selectedEconTool) return null;
    const method = String(econParams.method ?? '');
    if (method !== 'bruteforce' && method !== 'smartbruteforce') return null;
    const assetStr = String(econParams.assetVars ?? '');
    const nAssets = assetStr.split(',').map(s => s.trim()).filter(Boolean).length;
    if (nAssets < 2) return null;
    const stepSize = Math.max(0.01, Math.min(0.5, Number(econParams.stepSize ?? 0.1)));
    const wMin = Number(econParams.minWeight ?? 0);
    const wMax = Number(econParams.maxWeight ?? 1);
    const maxCombs = Number(econParams.maxCombinations ?? 2_000_000);
    const estCombs = estimateBruteForceCombs(nAssets, stepSize, wMin, wMax);
    const estMs = estCombs * 0.003;
    const exceeds = estCombs > maxCombs;
    return { estCombs, estMs, exceeds, maxCombs };
  }, [selectedEconTool, econParams]);

  // Initialize default econ params when tool changes (adjust state during render)
  const [prevEconToolId, setPrevEconToolId] = useState<string | null>(null);
  if (selectedEconTool && selectedEconTool.id !== prevEconToolId) {
    setPrevEconToolId(selectedEconTool.id);
    const defaults: Record<string, unknown> = {};
    for (const param of selectedEconTool.params) {
      if (param.default !== undefined) defaults[param.id] = param.default;
    }
    setEconParams(defaults);
  }

  // ── Analysis parameter state ──
  const [testValue, setTestValue] = useState<number>(0);
  const [correlationMethod, setCorrelationMethod] = useState<CorrelationMethod>('pearson');
  const [confidenceLevel, setConfidenceLevel] = useState<number>(0.95);
  const [polynomialDegree, setPolynomialDegree] = useState<number>(2);
  const [clusterK, setClusterK] = useState<number>(3);
  const [clusterMode, setClusterMode] = useState<'manual' | 'auto'>('manual');
  const [clusterMaxK, setClusterMaxK] = useState<number>(10);
  const [canonicalSet1Size, setCanonicalSet1Size] = useState<number>(0); // 0 = auto (floor(n/2))
  const [partialControlCount, setPartialControlCount] = useState<number>(1);

  // ── Resizable splitter state ──
  const [sidebarWidth, setSidebarWidth] = useState(230);
  const [paramsWidth, setParamsWidth] = useState(520);
  const containerRef = useRef<HTMLDivElement>(null);
  const draggingCol = useRef<'left' | 'right' | null>(null);

  const onSplitterDown = useCallback((which: 'left' | 'right') => (e: React.MouseEvent) => {
    e.preventDefault();
    draggingCol.current = which;
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';

    const onMove = (ev: MouseEvent) => {
      if (!draggingCol.current || !containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      if (draggingCol.current === 'left') {
        const px = ev.clientX - rect.left;
        setSidebarWidth(Math.max(160, Math.min(400, px)));
      } else {
        const px = rect.right - ev.clientX;
        setParamsWidth(Math.max(320, Math.min(900, px)));
      }
    };

    const onUp = () => {
      draggingCol.current = null;
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };

    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  }, []);

  const { datasets, catalog, loadCatalog, ensureStockData, ensureAVData, addImportedDataset } = useAnalysisData();

  // Load all data sources on mount
  useEffect(() => {
    if (catalog.length === 0) loadCatalog();
    ensureAVData();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Auto-load data for all catalog stocks
  useEffect(() => {
    for (const entry of catalog) {
      ensureStockData(entry.symbol);
    }
  }, [catalog, ensureStockData]);

  // Auto-select first dataset once available (adjust state during render)
  if (!primaryDatasetId && datasets.length > 0) {
    setPrimaryDatasetId(datasets[0].id);
  }

  // Filtered datasets by frequency
  const filteredDatasets = useMemo(() => {
    if (!frequencyFilter) return datasets;
    return datasets.filter((ds) => ds.frequency === frequencyFilter);
  }, [datasets, frequencyFilter]);

  // Group filtered datasets by sourceType for dropdown
  const SOURCE_TYPE_LABELS: Record<string, string> = {
    stock: '[~] Stock Data',
    av: '[W] Alpha Vantage (API)',
    dataset: '[D] Custom Datasets',
    import: '[I] Imported Data',
  };
  const groupedDatasets = useMemo(() => {
    const groups = new Map<string, typeof filteredDatasets>();
    for (const ds of filteredDatasets) {
      const st = ds.sourceType ?? 'dataset';
      if (!groups.has(st)) groups.set(st, []);
      groups.get(st)!.push(ds);
    }
    return groups;
  }, [filteredDatasets]);

  // Available frequencies for filter dropdown
  const availableFrequencies = useMemo(() => {
    const freqs = new Set<DataFrequency>();
    for (const ds of datasets) {
      if (ds.frequency) freqs.add(ds.frequency);
    }
    return [...freqs].sort();
  }, [datasets]);

  // Get primary dataset (for Data Editor view)
  const primaryDataset = useMemo(
    () => datasets.find((d) => d.id === primaryDatasetId) ?? null,
    [datasets, primaryDatasetId],
  );

  // Auto-select first few columns from primary dataset when it changes (adjust state during render)
  const [prevPrimaryDsId, setPrevPrimaryDsId] = useState<string | null>(null);
  if (primaryDataset && primaryDataset.id !== prevPrimaryDsId) {
    setPrevPrimaryDsId(primaryDataset.id);
    const defaultKeys = primaryDataset.columns
      .slice(0, Math.min(3, primaryDataset.columns.length))
      .map((c) => makeVarKey(primaryDataset.id, c.id));
    setSelectedVarKeys(new Set(defaultKeys));
  }

  // Merge selected variables (cross-dataset aware)
  const mergedData = useMemo(
    () => mergeSelectedVariables(selectedVarKeys, datasets, fillStrategy),
    [selectedVarKeys, datasets, fillStrategy],
  );

  // Shortcut: merged columns ready for analysis
  const selectedColumns = mergedData.columns;

  // ── Results export callback (must be after selectedColumns) ──
  const exportMergedDataset = useCallback(() => {
    if (selectedColumns.length === 0) return;
    const now = new Date();
    const analysisLabel = activeMethodId
      ? ANALYSIS_METHODS.find(m => m.id === activeMethodId)?.label ?? activeMethodId
      : 'data';
    const name = generateResultName(mergedData.sourceDatasets, analysisLabel, now);
    const headers = selectedColumns.map(c => c.label);
    const rowCount = selectedColumns[0]?.values.length ?? 0;
    const rows: string[][] = [];
    for (let i = 0; i < rowCount; i++) {
      rows.push(selectedColumns.map(c => {
        const v = c.values[i];
        return v == null ? '' : String(v);
      }));
    }
    const result: ExportedResult = {
      id: `result-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      name,
      exportedAt: now.toISOString(),
      sourceDatasets: mergedData.sourceDatasets,
      analysisType: analysisLabel,
      headers,
      rows,
      rowCount,
      columnCount: headers.length,
      mergeStrategy: mergedData.strategy,
      fillStrategy: mergedData.fillStrategy ?? 'inner',
      tags: [],
    };
    addResult(result);
    // Also trigger CSV download
    downloadResultAsCsv(result.id);
    setSaveToast(`Exported: ${name}`);
    setTimeout(() => setSaveToast(null), 3000);
  }, [selectedColumns, activeMethodId, mergedData, addResult, downloadResultAsCsv]);

  // Build recommender variable data from selected columns
  const recommenderVars: RecommenderVariable[] = useMemo(
    () => selectedColumns.map((col) => ({
      id: col.id,
      label: col.label,
      values: col.values,
    })),
    [selectedColumns],
  );

  // Grouped analysis methods by category
  const methodsByCategory = useMemo(() => {
    const groups = new Map<string, AnalysisMethod[]>();
    for (const m of ANALYSIS_METHODS) {
      if (!groups.has(m.category)) groups.set(m.category, []);
      groups.get(m.category)!.push(m);
    }
    return groups;
  }, []);

  // Toggle analyze menu category
  const toggleMenuCategory = useCallback((cat: string) => {
    setAnalyzeMenuExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(cat)) next.delete(cat); else next.add(cat);
      return next;
    });
  }, []);

  // Toggle economics menu category (3-level nesting)
  const toggleEconCat = useCallback((key: string) => {
    setEconExpandedCats((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key); else next.add(key);
      return next;
    });
  }, []);

  // Select economics tool (deselects statistical method)
  const selectEconTool = useCallback((toolId: string) => {
    setSelectedEconToolId(toolId);
    setActiveMethodId(null); // deselect stat method
  }, []);

  // Run economics tool (async to keep UI responsive)
  const runEconAnalysis = useCallback(() => {
    if (!selectedEconTool || !selectedEconToolId || econRunning) return;

    setEconRunning(true);
    setEconElapsed(0);
    const t0 = Date.now();
    const timer = setInterval(() => setEconElapsed(Date.now() - t0), 100);

    // Defer heavy computation so the loading state renders first
    requestAnimationFrame(() => {
      setTimeout(() => {
        try {
          blockCounter.current += 1;
          const blockId = `block-${blockCounter.current}-${Date.now()}`;

          // Build data map from selected variables for variable-type params
          const dataVars: Record<string, number[]> = {};
          for (const col of selectedColumns) {
            dataVars[col.id] = col.values;
            dataVars[col.label] = col.values;
          }

          const result = runEconTool(selectedEconToolId, econParams, dataVars);
          const content = <EconomicsPanel result={result} />;

          const blockDatasetName = mergedData.sourceDatasets[0] ?? 'Parameter';
          const blockVariables = selectedEconTool.params.map(p => p.labelDe);

          // Store raw result data for save/load
          econBlockData.current.set(blockId, {
            result,
            toolId: selectedEconToolId,
            toolLabelDe: selectedEconTool.labelDe,
            params: { ...econParams },
            datasetName: blockDatasetName,
            variables: blockVariables,
            category: selectedEconTool.category,
            subcategoryDe: selectedEconTool.subcategoryDe,
          });

          // Build descriptive block title with method + key params
          const methodLabels: Record<string, string> = {
            analytical: 'Analytisch', gradient: 'Gradientenabstieg',
            montecarlo: 'Monte Carlo', ratiosmart: 'Score+Gradient',
            bruteforce: 'Brute Force', smartbruteforce: 'Smart Brute Force',
          };
          const methodKey = String(econParams.method ?? '');
          const methodLabel = methodLabels[methodKey] ?? methodKey;
          const titleParts = [selectedEconTool.labelDe];
          if (methodLabel) titleParts.push(methodLabel);
          const rf = econParams.rf;
          if (rf !== undefined && rf !== null && rf !== '') titleParts.push(`rf=${(Number(rf) * 100).toFixed(1)}%`);
          const assetStr = String(econParams.assetVars ?? '');
          const assetNames = assetStr.split(',').map(s => s.trim()).filter(Boolean);
          if (assetNames.length > 0) {
            titleParts.push(assetNames.length <= 4 ? assetNames.join(', ') : `${assetNames[0]}, ${assetNames[1]} +${assetNames.length - 2}`);
          }
          const econBlockTitle = titleParts.join(' | ');

          const newBlock = {
            id: blockId,
            timestamp: Date.now(),
            title: econBlockTitle,
            type: 'custom' as const,
            datasetName: blockDatasetName,
            variables: blockVariables,
            content,
            code: `// ${selectedEconTool.labelDe}\n// Tool: ${selectedEconToolId}\n${result.formula ? `// Formula: ${result.formula}` : ''}`,
          };

          setOutputBlocks((prev) => [...prev, newBlock]);
          setCenterView('output');
        } finally {
          clearInterval(timer);
          setEconRunning(false);
        }
      }, 16);
    });
  }, [selectedEconTool, selectedEconToolId, econParams, selectedColumns, mergedData, econRunning]);

  // -- Run Analysis --
  const runAnalysis = useCallback(() => {
    if (selectedColumns.length === 0 || !activeMethodId) return;

    blockCounter.current += 1;
    const blockId = `block-${blockCounter.current}-${Date.now()}`;

    const varSummary = selectedColumns.length <= 3
      ? selectedColumns.map((c) => c.label).join(', ')
      : `${selectedColumns[0].label}, ${selectedColumns[1].label} +${selectedColumns.length - 2}`;

    const datasetLabel = mergedData.sourceDatasets.length > 1
      ? `${mergedData.sourceDatasets.length} datasets (${mergedData.strategy})`
      : mergedData.sourceDatasets[0] ?? 'Unknown';

    let content: ReactNode = null;
    let code = '';
    let title = '';
    let blockType: OutputBlock['type'] = 'custom';

    if (activeMethodId === 'descriptives') {
      const results: DescriptiveResult[] = selectedColumns.map((col) =>
        computeDescriptive(col.id, col.label, col.values),
      );
      const boxplotData: BoxplotData[] = selectedColumns.map((col) =>
        computeBoxplot(col.label, col.values),
      );
      code = generateDescriptiveCode(selectedColumns.map((c) => c.label), datasetLabel);
      content = <DescriptiveStatsPanel results={results} boxplotData={boxplotData} />;
      title = `Descriptives: ${varSummary}`;
      blockType = 'descriptive';
    } else if (activeMethodId === 'frequencies') {
      const results = selectedColumns.map((col) =>
        computeFrequencies(col.id, col.label, col.values),
      );
      code = generateFrequenciesCode(selectedColumns.map((c) => c.label), datasetLabel);
      content = <FrequenciesPanel results={results} />;
      title = `Frequencies: ${varSummary}`;
      blockType = 'frequency';
    } else if (activeMethodId === 'explore') {
      const results = selectedColumns.map((col) =>
        computeExplore(col.id, col.label, col.values),
      );
      code = generateExploreCode(selectedColumns.map((c) => c.label), datasetLabel);
      content = <ExplorePanel results={results} />;
      title = `Explore: ${varSummary}`;
      blockType = 'explore';
    } else if (activeMethodId === 'bivariate') {
      const method = correlationMethod;
      const result = computeCorrelation(
        selectedColumns.map((c) => c.id),
        selectedColumns.map((c) => c.label),
        selectedColumns.map((c) => c.values),
        method,
      );
      code = generateCorrelationCode(selectedColumns.map((c) => c.label), datasetLabel, method);
      content = <CorrelationPanel result={result} />;
      title = `Correlations (${method}): ${varSummary}`;
      blockType = 'correlation';
    } else if (activeMethodId === 'linear') {
      const depCol = selectedColumns[0];
      const indepCols = selectedColumns.slice(1);
      if (indepCols.length === 0) return;
      const result = computeRegression(
        depCol.id, depCol.label, depCol.values,
        indepCols.map((c) => c.id),
        indepCols.map((c) => c.label),
        indepCols.map((c) => c.values),
      );
      code = generateRegressionCode(depCol.label, indepCols.map((c) => c.label), datasetLabel);
      content = <RegressionPanel result={result} />;
      title = `Regression: ${depCol.label} ~ ${indepCols.map((c) => c.label).join(' + ')}`;
      blockType = 'regression';
    } else if (activeMethodId === 'onesample-t') {
      const result = computeOneSampleT(
        selectedColumns.map((c) => c.id),
        selectedColumns.map((c) => c.label),
        selectedColumns.map((c) => c.values),
        testValue,
        confidenceLevel,
      );
      code = generateOneSampleTCode(selectedColumns.map((c) => c.label), testValue, datasetLabel);
      content = <OneSampleTPanel result={result} />;
      title = `One-Sample T: ${varSummary} (μ₀ = ${testValue})`;
      blockType = 'ttest';
    } else if (activeMethodId === 'independent-t') {
      // 1st selected = test variable, 2nd = grouping variable
      if (selectedColumns.length < 2) return;
      const testCol = selectedColumns[0];
      const groupCol = selectedColumns[1];
      // Auto-detect two unique group values
      const uniqueGroups = [...new Set(groupCol.values.filter((v) => !isNaN(v) && isFinite(v)))].sort((a, b) => a - b);
      if (uniqueGroups.length < 2) return;
      const result = computeIndependentT(
        testCol.id, testCol.label, testCol.values,
        groupCol.id, groupCol.label, groupCol.values,
        uniqueGroups[0], uniqueGroups[1],
      );
      code = generateIndependentTCode(testCol.label, groupCol.label, uniqueGroups[0], uniqueGroups[1], datasetLabel);
      content = <IndependentTPanel result={result} />;
      title = `Independent T: ${testCol.label} by ${groupCol.label}`;
      blockType = 'ttest';
    } else if (activeMethodId === 'oneway-anova') {
      // 1st selected = dependent, 2nd = factor
      if (selectedColumns.length < 2) return;
      const depCol = selectedColumns[0];
      const factorCol = selectedColumns[1];
      const result = computeOneWayAnova(
        depCol.id, depCol.label, depCol.values,
        factorCol.id, factorCol.label, factorCol.values,
      );
      code = generateOneWayAnovaCode(depCol.label, factorCol.label, datasetLabel);
      content = <AnovaPanel result={result} />;
      title = `ANOVA: ${depCol.label} by ${factorCol.label}`;
      blockType = 'anova';
    } else if (activeMethodId === 'crosstabs') {
      // 1st = row variable, 2nd = column variable
      if (selectedColumns.length < 2) return;
      const rowCol = selectedColumns[0];
      const colCol = selectedColumns[1];
      const result = computeCrosstabs(
        rowCol.id, rowCol.label, rowCol.values,
        colCol.id, colCol.label, colCol.values,
      );
      code = generateCrosstabsCode(rowCol.label, colCol.label, datasetLabel);
      content = <CrosstabsPanel result={result} />;
      title = `Crosstabs: ${rowCol.label} × ${colCol.label}`;
      blockType = 'custom';
    } else if (activeMethodId === 'partial') {
      // Need >= 3 vars: first vars are correlating, last N are the controls
      if (selectedColumns.length < 3) return;
      const nCtrl = Math.max(1, Math.min(partialControlCount, selectedColumns.length - 2));
      const corrCols = selectedColumns.slice(0, selectedColumns.length - nCtrl);
      const controlCols = selectedColumns.slice(selectedColumns.length - nCtrl);
      const result = computePartialCorrelation(
        corrCols.map((c) => c.id),
        corrCols.map((c) => c.label),
        corrCols.map((c) => c.values),
        controlCols.map((c) => c.id),
        controlCols.map((c) => c.label),
        controlCols.map((c) => c.values),
      );
      code = generatePartialCorrelationCode(corrCols.map((c) => c.label), controlCols.map((c) => c.label), datasetLabel);
      content = <PartialCorrelationPanel result={result} />;
      title = `Partial Corr: ${corrCols.map((c) => c.label).join(', ')} (ctrl: ${controlCols.map((c) => c.label).join(', ')})`;
      blockType = 'correlation';
    } else if (activeMethodId === 'paired-t') {
      if (selectedColumns.length < 2) return;
      const result = computePairedT(
        selectedColumns.map((c) => c.id),
        selectedColumns.map((c) => c.label),
        selectedColumns.map((c) => c.values),
        confidenceLevel,
      );
      code = generatePairedTCode(selectedColumns.map((c) => c.label), datasetLabel);
      content = <PairedTPanel result={result} />;
      title = `Paired T: ${selectedColumns.map((c) => c.label).join(', ')}`;
      blockType = 'ttest';
    } else if (activeMethodId === 'mann-whitney') {
      if (selectedColumns.length < 2) return;
      const testCol = selectedColumns[0];
      const groupCol = selectedColumns[1];
      const uniqueGroups = [...new Set(groupCol.values.filter((v) => !isNaN(v) && isFinite(v)))].sort((a, b) => a - b);
      if (uniqueGroups.length < 2) return;
      const result = computeMannWhitney(
        testCol.id, testCol.label, testCol.values,
        groupCol.id, groupCol.label, groupCol.values,
        uniqueGroups[0], uniqueGroups[1],
      );
      code = generateMannWhitneyCode(testCol.label, groupCol.label, uniqueGroups[0], uniqueGroups[1], datasetLabel);
      content = <MannWhitneyPanel result={result} />;
      title = `Mann-Whitney: ${testCol.label} by ${groupCol.label}`;
      blockType = 'custom';
    } else if (activeMethodId === 'kruskal') {
      if (selectedColumns.length < 2) return;
      const depCol = selectedColumns[0];
      const factorCol = selectedColumns[1];
      const result = computeKruskalWallis(
        depCol.id, depCol.label, depCol.values,
        factorCol.id, factorCol.label, factorCol.values,
      );
      code = generateKruskalWallisCode(depCol.label, factorCol.label, datasetLabel);
      content = <KruskalWallisPanel result={result} />;
      title = `Kruskal-Wallis: ${depCol.label} by ${factorCol.label}`;
      blockType = 'custom';
    } else if (activeMethodId === 'logistic') {
      // 1st = binary dep, rest = predictors
      if (selectedColumns.length < 2) return;
      const depCol = selectedColumns[0];
      const predCols = selectedColumns.slice(1);
      const predMatrix = depCol.values.map((_, i) => predCols.map(c => c.values[i]));
      const result = computeLogisticRegression(
        depCol.values, predMatrix, depCol.label,
        predCols.map(c => c.label),
      );
      code = result.generated_code ?? '';
      content = <LogisticRegressionPanel result={result} />;
      title = `Logistic: ${depCol.label} ~ ${predCols.map(c => c.label).join(' + ')}`;
      blockType = 'regression';
    } else if (activeMethodId === 'polynomial') {
      // 1st = dep, 2nd = indep
      if (selectedColumns.length < 2) return;
      const depCol = selectedColumns[0];
      const indepCol = selectedColumns[1];
      const deg = polynomialDegree;
      const result = computePolynomialRegression(
        depCol.values, indepCol.values, depCol.label, indepCol.label, deg,
      );
      code = result.generated_code ?? '';
      content = <PolynomialRegressionPanel result={result} />;
      title = `Polynomial (deg ${deg}): ${depCol.label} ~ ${indepCol.label}`;
      blockType = 'regression';
    } else if (activeMethodId === 'covariance') {
      // All selected vars
      if (selectedColumns.length < 2) return;
      const data = selectedColumns[0].values.map((_, i) =>
        selectedColumns.map(c => c.values[i]),
      );
      const result = computeCovarianceMatrix(
        data, selectedColumns.map(c => c.label),
      );
      code = result.generated_code ?? '';
      content = <CovariancePanel result={result} />;
      title = `Covariance: ${varSummary}`;
      blockType = 'correlation';
    } else if (activeMethodId === 'cross-corr') {
      // Exactly 2 time series
      if (selectedColumns.length < 2) return;
      const result = computeCrossCorrelation(
        selectedColumns[0].values, selectedColumns[1].values,
        selectedColumns[0].label, selectedColumns[1].label,
      );
      code = result.generated_code ?? '';
      content = <CrossCorrelationPanel result={result} />;
      title = `CCF: ${selectedColumns[0].label} × ${selectedColumns[1].label}`;
      blockType = 'correlation';
    } else if (activeMethodId === 'manova') {
      // DVs = all except last, last = factor
      if (selectedColumns.length < 3) return;
      const dvCols = selectedColumns.slice(0, -1);
      const factorCol = selectedColumns[selectedColumns.length - 1];
      const factorLabels = factorCol.values.map(v => String(v));
      const data = dvCols[0].values.map((_, i) => dvCols.map(c => c.values[i]));
      const result = computeManova(
        data, factorLabels, dvCols.map(c => c.label), factorCol.label,
      );
      code = result.generated_code ?? '';
      content = <ManovaPanel result={result} />;
      title = `MANOVA: ${dvCols.map(c => c.label).join(', ')} by ${factorCol.label}`;
      blockType = 'anova';
    } else if (activeMethodId === 'cluster') {
      // All selected vars
      if (selectedColumns.length < 2) return;
      const data = selectedColumns[0].values.map((_, i) =>
        selectedColumns.map(c => c.values[i]),
      );
      const k = clusterMode === 'manual' ? clusterK : 3; // auto mode determines K itself
      const result = computeClusterAnalysis(
        data, selectedColumns.map(c => c.label), k, 'k-means', 100, clusterMode, clusterMaxK,
      );
      code = result.generated_code ?? '';
      content = <ClusterAnalysisPanel result={result} />;
      title = clusterMode === 'auto'
        ? `Cluster (Auto K=${result.k}): ${varSummary}`
        : `Cluster (K=${k}): ${varSummary}`;
      blockType = 'custom';
    } else if (activeMethodId === 'discriminant') {
      // Predictors = all except last, last = group var
      if (selectedColumns.length < 3) return;
      const predCols = selectedColumns.slice(0, -1);
      const groupCol = selectedColumns[selectedColumns.length - 1];
      const groupLabels = groupCol.values.map(v => String(v));
      const data = predCols[0].values.map((_, i) => predCols.map(c => c.values[i]));
      const result = computeDiscriminantAnalysis(
        data, groupLabels, predCols.map(c => c.label), groupCol.label,
      );
      code = result.generated_code ?? '';
      content = <DiscriminantPanel result={result} />;
      title = `Discriminant: ${predCols.map(c => c.label).join(', ')} → ${groupCol.label}`;
      blockType = 'custom';
    } else if (activeMethodId === 'canonical') {
      // Split vars into two sets
      if (selectedColumns.length < 4) return;
      const split = canonicalSet1Size > 0 && canonicalSet1Size < selectedColumns.length
        ? canonicalSet1Size
        : Math.floor(selectedColumns.length / 2);
      const set1 = selectedColumns.slice(0, split);
      const set2 = selectedColumns.slice(split);
      const s1Data = set1[0].values.map((_, i) => set1.map(c => c.values[i]));
      const s2Data = set2[0].values.map((_, i) => set2.map(c => c.values[i]));
      const result = computeCanonicalCorrelation(
        s1Data, s2Data, set1.map(c => c.label), set2.map(c => c.label),
      );
      code = result.generated_code ?? '';
      content = <CanonicalCorrelationPanel result={result} />;
      title = `CCA: {${set1.map(c => c.label).join(', ')}} × {${set2.map(c => c.label).join(', ')}}`;
      blockType = 'correlation';
    } else if (activeMethodId === 'mds') {
      // All selected vars — observations are rows
      if (selectedColumns.length < 3) return;
      const data = selectedColumns[0].values.map((_, i) =>
        selectedColumns.map(c => c.values[i]),
      );
      const labels = data.map((_, i) => `Obs ${i + 1}`);
      const result = computeMds(data, labels, 2);
      code = result.generated_code ?? '';
      content = <MdsPanel result={result} />;
      title = `MDS (2D): ${varSummary}`;
      blockType = 'custom';
    } else if (activeMethodId === 'pca') {
      if (selectedColumns.length < 3) return;
      const data = selectedColumns[0].values.map((_, i) =>
        selectedColumns.map(c => c.values[i]),
      );
      const result = computePca(
        data, selectedColumns.map(c => c.label),
      );
      code = result.generated_code ?? '';
      content = <PcaPanel result={result} />;
      title = `PCA: ${varSummary}`;
      blockType = 'custom';
    } else if (activeMethodId === 'factor') {
      if (selectedColumns.length < 3) return;
      const data = selectedColumns[0].values.map((_, i) =>
        selectedColumns.map(c => c.values[i]),
      );
      const result = computeFactorAnalysis(
        data, selectedColumns.map(c => c.label),
      );
      code = result.generated_code ?? '';
      content = <FactorAnalysisPanel result={result} />;
      title = `Factor Analysis: ${varSummary}`;
      blockType = 'custom';
    }

    if (!content) return;

    // Build merge info for output block
    const mergeInfo = mergedData.sourceDatasets.length > 1
      ? `\n# Merge: ${mergedData.strategy} — ${mergedData.messages.join('\n# ')}`
      : '';

    const newBlock: OutputBlock = {
      id: blockId,
      timestamp: Date.now(),
      title,
      type: blockType,
      datasetName: datasetLabel,
      variables: selectedColumns.map((c) => c.label),
      content,
      code: code + mergeInfo,
    };

    setOutputBlocks((prev) => [...prev, newBlock]);
    setCenterView('output');
  }, [selectedColumns, activeMethodId, mergedData, correlationMethod, testValue, confidenceLevel, partialControlCount, polynomialDegree, clusterK, clusterMode, clusterMaxK, canonicalSet1Size]);

  // Remove output block
  const removeBlock = useCallback((id: string) => {
    setOutputBlocks((prev) => prev.filter((b) => b.id !== id));
  }, []);

  // Clear all output
  const clearAllOutput = useCallback(() => {
    setOutputBlocks([]);
  }, []);

  // ── Save single analysis block ──
  const handleSaveBlock = useCallback((blockId: string) => {
    // 1) Try econ block data first
    const econData = econBlockData.current.get(blockId);
    if (econData) {
      const assetVars = String(econData.params.assetVars ?? '').split(',').map(s => s.trim()).filter(Boolean);
      const name = generateAnalysisName(econData.toolLabelDe, econData.params, assetVars);
      const saved: SavedAnalysis = {
        id: `sa-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        name,
        subtitle: `${econData.toolLabelDe} | ${econData.datasetName}`,
        category: deriveCategory(econData.category, econData.subcategoryDe),
        toolId: econData.toolId,
        toolLabelDe: econData.toolLabelDe,
        params: econData.params,
        result: econData.result,
        datasetName: econData.datasetName,
        variables: assetVars.length > 0 ? assetVars : econData.variables,
        createdAt: new Date().toISOString(),
        tags: [],
      };
      saveAnalysis(saved);
      setSaveToast(`[OK] Analyse gespeichert: ${name}`);
      setTimeout(() => setSaveToast(null), 3000);
      return;
    }

    // 2) Try stat block — extract data from React element props
    const block = outputBlocks.find(b => b.id === blockId);
    if (block) {
      const statData = extractStatData(block.content);
      if (statData) {
        const name = generateStatAnalysisName(block.title, block.datasetName);
        const saved: SavedAnalysis = {
          id: `sa-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          name,
          subtitle: `${block.title} | ${block.datasetName}`,
          category: deriveCategoryFromMethod(statData.methodId),
          toolId: `stat-${statData.methodId}`,
          toolLabelDe: block.title,
          params: {},
          statMethodId: statData.methodId,
          statResults: statData.statResults,
          statExtraData: statData.statExtraData,
          datasetName: block.datasetName,
          variables: block.variables,
          createdAt: new Date().toISOString(),
          tags: [],
        };
        saveAnalysis(saved);
        setSaveToast(`[OK] Analyse gespeichert: ${name}`);
        setTimeout(() => setSaveToast(null), 3000);
        return;
      }
    }

    setSaveToast('[!!] Diese Analyse kann nicht gespeichert werden (keine Rohdaten verfügbar)');
    setTimeout(() => setSaveToast(null), 3000);
  }, [saveAnalysis, outputBlocks]);

  // ── Save all blocks as a session ──
  const handleSaveAll = useCallback(() => {
    const saveable: SavedAnalysis[] = [];
    for (const block of outputBlocks) {
      const econData = econBlockData.current.get(block.id);
      if (econData) {
        // Econ block
        const assetVars = String(econData.params.assetVars ?? '').split(',').map(s => s.trim()).filter(Boolean);
        saveable.push({
          id: `sa-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          name: generateAnalysisName(econData.toolLabelDe, econData.params, assetVars),
          subtitle: `${econData.toolLabelDe} | ${econData.datasetName}`,
          category: deriveCategory(econData.category, econData.subcategoryDe),
          toolId: econData.toolId,
          toolLabelDe: econData.toolLabelDe,
          params: econData.params,
          result: econData.result,
          datasetName: econData.datasetName,
          variables: assetVars.length > 0 ? assetVars : econData.variables,
          createdAt: new Date().toISOString(),
          tags: [],
        });
        continue;
      }
      // Stat block — extract from React element props
      const statData = extractStatData(block.content);
      if (statData) {
        saveable.push({
          id: `sa-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          name: generateStatAnalysisName(block.title, block.datasetName),
          subtitle: `${block.title} | ${block.datasetName}`,
          category: deriveCategoryFromMethod(statData.methodId),
          toolId: `stat-${statData.methodId}`,
          toolLabelDe: block.title,
          params: {},
          statMethodId: statData.methodId,
          statResults: statData.statResults,
          statExtraData: statData.statExtraData,
          datasetName: block.datasetName,
          variables: block.variables,
          createdAt: new Date().toISOString(),
          tags: [],
        });
      }
    }
    if (saveable.length === 0) {
      setSaveToast('[!!] Keine speicherbaren Analysen vorhanden');
      setTimeout(() => setSaveToast(null), 3000);
      return;
    }
    // Determine overall category
    const cats = new Set(saveable.map(a => a.category));
    const overallCat = cats.size === 1 ? [...cats][0] : 'kombiniert';
    const sessionName = generateSessionName(saveable.length);
    saveSession({
      id: `ss-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      name: sessionName,
      description: `${saveable.length} Analysen gespeichert`,
      category: overallCat,
      analyses: saveable,
      createdAt: new Date().toISOString(),
      tags: [],
    });
    setSaveToast(`[OK] Sitzung gespeichert: ${sessionName}`);
    setTimeout(() => setSaveToast(null), 3000);
  }, [outputBlocks, saveSession]);

  // ── Load saved session into output blocks ──
  const loadSession = useCallback((analyses: SavedAnalysis[]) => {
    const newBlocks: OutputBlock[] = analyses.map((a, i) => {
      blockCounter.current += 1;
      const blockId = `block-${blockCounter.current}-${Date.now()}-${i}`;

      let content: ReactNode;

      if (a.statMethodId && a.statResults !== undefined) {
        // Stat analysis — render the appropriate panel
        content = renderStatPanel(a.statMethodId, a.statResults, a.statExtraData);
      } else if (a.result) {
        // Econ analysis
        content = <EconomicsPanel result={a.result} />;

        // Store data for potential re-save
        econBlockData.current.set(blockId, {
          result: a.result,
          toolId: a.toolId,
          toolLabelDe: a.toolLabelDe,
          params: a.params,
          datasetName: a.datasetName,
          variables: a.variables,
          category: a.result.toolId?.startsWith('econ') ? 'Finanzökonomik' : '',
          subcategoryDe: '',
        });
      } else {
        content = <div style={{ padding: '1rem', color: 'var(--text-secondary)' }}>Keine Daten verfügbar</div>;
      }

      return {
        id: blockId,
        timestamp: new Date(a.createdAt).getTime(),
        title: a.name,
        type: 'custom' as const,
        datasetName: a.datasetName,
        variables: a.variables,
        content,
        code: `// Geladen: ${a.name}\n// Tool: ${a.toolId}`,
      };
    });
    setOutputBlocks(newBlocks);
    setCenterView('output');
  }, []);

  // ── Consume pending load from sidebar ──
  useEffect(() => {
    if (pendingLoad) {
      loadSession(pendingLoad);
      consumeLoad();
    }
  }, [pendingLoad, loadSession, consumeLoad]);

  // Can we run?
  const activeMethod = ANALYSIS_METHODS.find((m) => m.id === activeMethodId);
  const canRun = !!(selectedColumns.length > 0 && activeMethodId &&
    activeMethod?.enabled === true &&
    selectedColumns.length >= (activeMethod?.minVars ?? 1));

  return (
    <div className="analysis analysis--spss" ref={containerRef}>
      {/* -- Left Sidebar: Analyze Menu + Dataset Selector -- */}
      <aside className="analysis__sidebar" style={{ width: sidebarWidth, minWidth: sidebarWidth, maxWidth: sidebarWidth }}>
        {/* Dataset Selector */}
        <div className="analysis__ds-select-area">
          <div className="analysis__sidebar-header">
            Dataset
            <button
              className="analysis__import-btn-small"
              onClick={() => setShowImportDialog(true)}
              title="Daten importieren (CSV, JSON, API)"
            >
              {'\u2b07'} Import
            </button>
          </div>

          {/* Frequency Filter */}
          {availableFrequencies.length > 1 && (
            <select
              className="analysis__freq-filter"
              value={frequencyFilter}
              onChange={(e) => setFrequencyFilter(e.target.value)}
            >
              <option value="">Alle Frequenzen ({datasets.length})</option>
              {availableFrequencies.map((f) => (
                <option key={f} value={f}>
                  {f === 'daily' ? 'Täglich' : f === 'weekly' ? 'Wöchentlich' : f === 'monthly' ? 'Monatlich' : f === 'quarterly' ? 'Quartalsweise' : f === 'annual' ? 'Jährlich' : f === 'snapshot' ? 'Snapshot' : 'Unbekannt'}
                  {' '}({datasets.filter((d) => d.frequency === f).length})
                </option>
              ))}
            </select>
          )}

          <select
            className="analysis__data-select"
            value={primaryDatasetId ?? ''}
            onChange={(e) => { if (e.target.value) setPrimaryDatasetId(e.target.value); }}
          >
            <option value="" disabled>Select dataset...</option>
            {groupedDatasets.size > 1 ? (
              [...groupedDatasets.entries()].map(([st, dsGroup]) => (
                <optgroup key={st} label={SOURCE_TYPE_LABELS[st] ?? st}>
                  {dsGroup.map((ds) => (
                    <option key={ds.id} value={ds.id}>
                      {ds.name} ({ds.columns.length} vars{ds.frequency ? ` · ${ds.frequency}` : ''})
                    </option>
                  ))}
                </optgroup>
              ))
            ) : (
              filteredDatasets.map((ds) => (
                <option key={ds.id} value={ds.id}>
                  {ds.name} ({ds.columns.length} vars{ds.frequency ? ` · ${ds.frequency}` : ''})
                </option>
              ))
            )}
          </select>
        </div>

        {/* Analyze Menu Tree */}
        <div className="analysis__sidebar-header" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <span>Analyze</span>
          <span style={{ display: 'flex', gap: 2 }}>
            <button
              className="analyze-menu__expand-btn"
              title="Expand All"
              onClick={() => setAnalyzeMenuExpanded(new Set([...methodsByCategory.keys()]))}
              style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', fontSize: 13, padding: '0 3px', lineHeight: 1 }}
            >
              ⊞
            </button>
            <button
              className="analyze-menu__expand-btn"
              title="Collapse All"
              onClick={() => setAnalyzeMenuExpanded(new Set())}
              style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', fontSize: 13, padding: '0 3px', lineHeight: 1 }}
            >
              ⊟
            </button>
          </span>
        </div>
        <nav className="analyze-menu">
          {[...methodsByCategory.entries()].map(([category, methods]) => (
            <div key={category} className="analyze-menu__group">
              <button
                className="analyze-menu__category"
                onClick={() => toggleMenuCategory(category)}
              >
                <span className="analyze-menu__chevron" style={{ transform: analyzeMenuExpanded.has(category) ? 'rotate(0deg)' : 'rotate(-90deg)' }}>
                  {'\u25be'}
                </span>
                {category}
              </button>
              {analyzeMenuExpanded.has(category) && (
                <div className="analyze-menu__items">
                  {methods.map((m) => (
                    <button
                      key={m.id}
                      className={`analyze-menu__item ${activeMethodId === m.id ? 'analyze-menu__item--active' : ''} ${!m.enabled ? 'analyze-menu__item--disabled' : ''}`}
                      onClick={() => { if (m.enabled) { setActiveMethodId(m.id); setSelectedEconToolId(null); } }}
                      title={m.description}
                    >
                      <span className="analyze-menu__icon">{m.icon}</span>
                      <span className="analyze-menu__label">{m.label}</span>
                      {!m.enabled && <span className="analyze-menu__badge">Soon</span>}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ))}
        </nav>

          {/* ── Economic Tools (3-level nested tree) ── */}
          <div className="econ-menu">
            <button className="econ-menu__top" onClick={() => setEconMenuExpanded(!econMenuExpanded)}>
              <span className="econ-menu__chevron" style={{ transform: econMenuExpanded ? 'rotate(0deg)' : 'rotate(-90deg)' }}>{'\u25be'}</span>
              Economic Tools
              <span style={{ fontSize: '9px', opacity: 0.6, marginLeft: 'auto' }}>103</span>
            </button>
            {econMenuExpanded && econHierarchy.map((mainCat) => (
              <div key={mainCat.key} className="econ-menu__maincat">
                <button className="econ-menu__maincat-btn" onClick={() => toggleEconCat(mainCat.key)}>
                  <span className="econ-menu__chevron" style={{ transform: econExpandedCats.has(mainCat.key) ? 'rotate(0deg)' : 'rotate(-90deg)' }}>{'\u25be'}</span>
                  {mainCat.icon} {mainCat.key}
                </button>
                {econExpandedCats.has(mainCat.key) && mainCat.subcategories.map((sub) => (
                  <div key={sub.key} className="econ-menu__subcat">
                    <button className="econ-menu__subcat-btn" onClick={() => toggleEconCat(`${mainCat.key}/${sub.key}`)}>
                      <span className="econ-menu__chevron" style={{ transform: econExpandedCats.has(`${mainCat.key}/${sub.key}`) ? 'rotate(0deg)' : 'rotate(-90deg)' }}>{'\u25be'}</span>
                      {sub.labelDe}
                      <span style={{ fontSize: '9px', opacity: 0.5, marginLeft: 'auto' }}>{sub.tools.length}</span>
                    </button>
                    {econExpandedCats.has(`${mainCat.key}/${sub.key}`) && (
                      <div className="econ-menu__tools">
                        {sub.tools.map((tool) => (
                          <button
                            key={tool.id}
                            className={`econ-menu__tool ${selectedEconToolId === tool.id ? 'econ-menu__tool--active' : ''}`}
                            onClick={() => selectEconTool(tool.id)}
                            title={tool.descriptionDe}
                          >
                            <span className="econ-menu__tool-icon">{tool.icon}</span>
                            <span className="econ-menu__tool-label">{tool.labelDe}</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ))}
          </div>
        {/* View Toggle */}
        <div className="analysis__view-toggle">
          <button
            className={`analysis__view-btn ${centerView === 'data-editor' ? 'analysis__view-btn--active' : ''}`}
            onClick={() => setCenterView('data-editor')}
          >
            Data Editor
          </button>
          <button
            className={`analysis__view-btn ${centerView === 'output' ? 'analysis__view-btn--active' : ''}`}
            onClick={() => setCenterView('output')}
          >
            Output
            {outputBlocks.length > 0 && (
              <span className="analysis__view-badge">{outputBlocks.length}</span>
            )}
          </button>
        </div>

        {/* Glossary button */}
        <div className="analysis__glossary-area">
          <StatGlossary compact />
        </div>
      </aside>

      {/* Left Splitter */}
      <div className="analysis__splitter" onMouseDown={onSplitterDown('left')} title="Ziehen zum Anpassen" />

      {/* -- Center: Data Editor / Output Viewer -- */}
      <div className="analysis__workspace">
        <div className="analysis__workspace-header">
          <div>
            <span className="analysis__workspace-title">
              {centerView === 'data-editor' ? 'Data Editor' : 'Output Viewer'}
            </span>
            {primaryDataset && (
              <span className="analysis__workspace-subtitle">
                {primaryDataset.name}
                {centerView === 'data-editor' && ` \u00b7 ${primaryDataset.rowCount} cases \u00b7 ${primaryDataset.columns.length} variables`}
              </span>
            )}
          </div>
          <div className="analysis__workspace-actions">
            {activeMethodId && (
              <button
                className="analysis__run-btn"
                onClick={runAnalysis}
                disabled={!canRun}
                title={!canRun ? 'Select variables and an enabled method' : `Run ${ANALYSIS_METHODS.find((m) => m.id === activeMethodId)?.label}`}
              >
                {'\u25b6'} Run
              </button>
            )}
            {selectedEconToolId && (
              <button
                className="analysis__run-btn"
                onClick={runEconAnalysis}
                disabled={econRunning}
                title={econRunning ? 'Berechnung läuft…' : `Run ${selectedEconTool?.labelDe ?? ''}`}
              >
                {econRunning ? `⏳ ${(econElapsed / 1000).toFixed(1)}s` : '▶ Run'}
              </button>
            )}
          </div>
        </div>

        <div className="analysis__content">
          {centerView === 'data-editor' ? (
            primaryDataset ? (
              <DataEditor dataset={primaryDataset} onImportData={() => setShowImportDialog(true)} />
            ) : (
              <div className="analysis__empty">
                <span className="analysis__empty-icon">D</span>
                <p className="analysis__empty-text">
                  Select a dataset from the sidebar to view and analyze data.
                </p>
              </div>
            )
          ) : (
            <OutputViewer
              blocks={outputBlocks}
              onRemoveBlock={removeBlock}
              onClearAll={clearAllOutput}
              onSaveBlock={handleSaveBlock}
              onSaveAll={handleSaveAll}
            />
          )}
        </div>
      </div>

      {/* Right Splitter */}
      <div className="analysis__splitter" onMouseDown={onSplitterDown('right')} title="Ziehen zum Anpassen" />

      {/* -- Right Panel: Cross-Dataset Variable Selector -- */}
      <aside className="analysis__params" style={{ width: paramsWidth, minWidth: paramsWidth, maxWidth: paramsWidth }}>
        <div className="analysis__params-header">
          {selectedEconTool
            ? `${selectedEconTool.labelDe} — Parameter`
            : activeMethodId
              ? `${ANALYSIS_METHODS.find((m) => m.id === activeMethodId)?.label ?? 'Analysis'} Variables`
              : 'Variables'}
          <InfoTip title="Variable Selector" text={STAT_INFO.variableSelectorGuide} />
        </div>
        <div className="analysis__params-body">
          {datasets.length > 0 ? (
            <>
              {/* Method Info Banner */}
              {activeMethodId && (
                <div className="analysis__method-banner">
                  <span className="analysis__method-banner-label">
                    {ANALYSIS_METHODS.find((m) => m.id === activeMethodId)?.label}
                    {METHOD_GUIDE_MAP[activeMethodId] && STAT_INFO[METHOD_GUIDE_MAP[activeMethodId]] && (
                      <InfoTip
                        title={`${ANALYSIS_METHODS.find((m) => m.id === activeMethodId)?.label ?? 'Method'} — Guide`}
                        text={STAT_INFO[METHOD_GUIDE_MAP[activeMethodId]]}
                      />
                    )}
                  </span>
                  <span className="analysis__method-banner-desc">
                    {ANALYSIS_METHODS.find((m) => m.id === activeMethodId)?.description}
                  </span>
                  {activeMethodId === 'linear' && (
                    <span className="analysis__method-banner-hint">
                      1st variable = Dependent (Y), remaining = Independent (X)
                    </span>
                  )}
                  {activeMethodId === 'logistic' && (
                    <span className="analysis__method-banner-hint">
                      1st variable = Binary Dependent (Y), remaining = Predictors (X)
                    </span>
                  )}
                  {activeMethodId === 'polynomial' && (
                    <span className="analysis__method-banner-hint">
                      1st variable = Dependent (Y), 2nd = Independent (X)
                    </span>
                  )}
                  {activeMethodId === 'bivariate' && selectedColumns.length < 2 && (
                    <span className="analysis__method-banner-hint">
                      Select at least 2 variables for correlation analysis
                    </span>
                  )}
                  {activeMethodId === 'partial' && (
                    <span className="analysis__method-banner-hint">
                      First variables = Correlating, last variable = Control
                    </span>
                  )}
                  {activeMethodId === 'paired-t' && (
                    <span className="analysis__method-banner-hint">
                      Variables paired in order: (1st, 2nd), (3rd, 4th), ...
                    </span>
                  )}
                  {(activeMethodId === 'mann-whitney' || activeMethodId === 'independent-t') && (
                    <span className="analysis__method-banner-hint">
                      1st variable = Test variable, 2nd = Grouping variable
                    </span>
                  )}
                  {(activeMethodId === 'kruskal' || activeMethodId === 'oneway-anova') && (
                    <span className="analysis__method-banner-hint">
                      1st variable = Dependent, 2nd = Factor (grouping)
                    </span>
                  )}
                  {activeMethodId === 'manova' && (
                    <span className="analysis__method-banner-hint">
                      First variables = Dependent Variables, last = Factor
                    </span>
                  )}
                  {activeMethodId === 'discriminant' && (
                    <span className="analysis__method-banner-hint">
                      First variables = Predictors, last = Group variable
                    </span>
                  )}
                  {activeMethodId === 'canonical' && (
                    <span className="analysis__method-banner-hint">
                      First half = Set 1, second half = Set 2 (min 4 variables)
                    </span>
                  )}
                  {activeMethodId === 'crosstabs' && (
                    <span className="analysis__method-banner-hint">
                      1st variable = Row, 2nd = Column
                    </span>
                  )}
                  {activeMethodId === 'cross-corr' && (
                    <span className="analysis__method-banner-hint">
                      2 time series: lead/lag cross-correlation (CCF)
                    </span>
                  )}
                </div>
              )}

              {/* ── Analysis Options Panel ────────────────────── */}
              {activeMethodId && (
                <div className="analysis__options-panel">
                  {/* Correlation method selector */}
                  {activeMethodId === 'bivariate' && (
                    <label className="analysis__option-row">
                      <span className="analysis__option-label">Method</span>
                      <select
                        className="analysis__option-select"
                        value={correlationMethod}
                        onChange={(e) => setCorrelationMethod(e.target.value as CorrelationMethod)}
                      >
                        <option value="pearson">Pearson</option>
                        <option value="spearman">Spearman</option>
                        <option value="kendall">Kendall&apos;s τ</option>
                      </select>
                    </label>
                  )}

                  {/* Test value for one-sample t */}
                  {activeMethodId === 'onesample-t' && (
                    <label className="analysis__option-row">
                      <span className="analysis__option-label">Test Value (μ₀)</span>
                      <input
                        type="number"
                        className="analysis__option-input"
                        value={testValue}
                        step="any"
                        onChange={(e) => setTestValue(parseFloat(e.target.value) || 0)}
                      />
                    </label>
                  )}

                  {/* Confidence level for tests */}
                  {(activeMethodId === 'onesample-t' || activeMethodId === 'independent-t' || activeMethodId === 'oneway-anova' || activeMethodId === 'paired-t' || activeMethodId === 'mann-whitney') && (
                    <label className="analysis__option-row">
                      <span className="analysis__option-label">Confidence Level</span>
                      <select
                        className="analysis__option-select"
                        value={confidenceLevel}
                        onChange={(e) => setConfidenceLevel(parseFloat(e.target.value))}
                      >
                        <option value={0.90}>90%</option>
                        <option value={0.95}>95%</option>
                        <option value={0.99}>99%</option>
                      </select>
                    </label>
                  )}

                  {/* Polynomial degree */}
                  {activeMethodId === 'polynomial' && (
                    <label className="analysis__option-row">
                      <span className="analysis__option-label">Degree</span>
                      <select
                        className="analysis__option-select"
                        value={polynomialDegree}
                        onChange={(e) => setPolynomialDegree(parseInt(e.target.value, 10))}
                      >
                        <option value={2}>2 (Quadratic)</option>
                        <option value={3}>3 (Cubic)</option>
                        <option value={4}>4 (Quartic)</option>
                        <option value={5}>5 (Quintic)</option>
                      </select>
                    </label>
                  )}

                  {/* Cluster Mode + K */}
                  {activeMethodId === 'cluster' && (
                    <>
                      <label className="analysis__option-row">
                        <span className="analysis__option-label">Modus</span>
                        <select
                          className="analysis__option-select"
                          value={clusterMode}
                          onChange={(e) => setClusterMode(e.target.value as 'manual' | 'auto')}
                        >
                          <option value="manual">Manuell (K vorgeben)</option>
                          <option value="auto">Automatisch (K bestimmen)</option>
                        </select>
                      </label>
                      {clusterMode === 'manual' && (
                        <label className="analysis__option-row">
                          <span className="analysis__option-label">Number of Clusters (K)</span>
                          <input
                            type="number"
                            className="analysis__option-input"
                            value={clusterK}
                            min={2}
                            max={20}
                            step={1}
                            onChange={(e) => setClusterK(Math.max(2, parseInt(e.target.value, 10) || 3))}
                          />
                        </label>
                      )}
                      {clusterMode === 'auto' && (
                        <label className="analysis__option-row">
                          <span className="analysis__option-label">Max K (Obergrenze)</span>
                          <input
                            type="number"
                            className="analysis__option-input"
                            value={clusterMaxK}
                            min={3}
                            max={30}
                            step={1}
                            onChange={(e) => setClusterMaxK(Math.max(3, parseInt(e.target.value, 10) || 10))}
                          />
                        </label>
                      )}
                      {clusterMode === 'auto' && (
                        <span className="analysis__method-banner-hint">
                          Evaluiert K=2..{clusterMaxK} via Elbow (WCSS) + Silhouette und wählt automatisch das optimale K.
                        </span>
                      )}
                    </>
                  )}

                  {/* Canonical Set 1 Size */}
                  {activeMethodId === 'canonical' && selectedColumns.length >= 4 && (
                    <label className="analysis__option-row">
                      <span className="analysis__option-label">Set 1 Size</span>
                      <select
                        className="analysis__option-select"
                        value={canonicalSet1Size || Math.floor(selectedColumns.length / 2)}
                        onChange={(e) => setCanonicalSet1Size(parseInt(e.target.value, 10))}
                      >
                        {Array.from({ length: selectedColumns.length - 1 }, (_, i) => i + 1)
                          .filter(n => n >= 1 && selectedColumns.length - n >= 1)
                          .map(n => (
                            <option key={n} value={n}>
                              {n} var{n > 1 ? 's' : ''} in Set 1, {selectedColumns.length - n} in Set 2
                            </option>
                          ))
                        }
                      </select>
                    </label>
                  )}

                  {/* Partial Control Count */}
                  {activeMethodId === 'partial' && selectedColumns.length >= 3 && (
                    <label className="analysis__option-row">
                      <span className="analysis__option-label">Control Variables (from end)</span>
                      <select
                        className="analysis__option-select"
                        value={partialControlCount}
                        onChange={(e) => setPartialControlCount(parseInt(e.target.value, 10))}
                      >
                        {Array.from({ length: selectedColumns.length - 2 }, (_, i) => i + 1).map(n => (
                          <option key={n} value={n}>
                            {n} control{n > 1 ? 's' : ''} ({selectedColumns.length - n} correlating)
                          </option>
                        ))}
                      </select>
                    </label>
                  )}
                </div>
              )}

              {/* Analysis Recommender — smart test suggestions */}
              <AnalysisRecommender
                variables={recommenderVars}
                activeMethodId={activeMethodId}
              />

              {/* ── Economics Tool Parameter Form ── */}
              {selectedEconTool && (
                <div className="analysis__econ-params-section">
                  <div className="analysis__method-banner">
                    <span className="analysis__method-banner-label">
                      {selectedEconTool.icon} {selectedEconTool.labelDe}
                      {selectedEconToolId && getEconHelpText(selectedEconToolId) && (
                        <InfoTip
                          title={`${selectedEconTool.labelDe} — Guide`}
                          text={getEconHelpText(selectedEconToolId)!}
                        />
                      )}
                    </span>
                    <span className="analysis__method-banner-desc">{selectedEconTool.descriptionDe}</span>
                  </div>
                  <div className="econ-params">
                    {selectedEconTool.params.filter(pp => !(selectedEconToolId === 'econ-100' && pp.id === 'comparisonSlots')).map((param) => {
                      return (
                        <div key={param.id} className="econ-params__field">
                          <label className="econ-params__label">{param.labelDe}</label>
                          {param.type === 'number' && (
                            <input
                              type="number"
                              className="econ-params__input"
                              value={econParams[param.id] as number ?? param.default ?? ''}
                              min={param.min}
                              max={param.max}
                              step={param.step ?? 'any'}
                              onChange={(e) => setEconParams(prev => ({ ...prev, [param.id]: parseFloat(e.target.value) || 0 }))}
                            />
                          )}
                          {param.type === 'select' && (
                            <select
                              className="econ-params__select"
                              value={econParams[param.id] as string ?? param.default ?? ''}
                              onChange={(e) => setEconParams(prev => ({ ...prev, [param.id]: e.target.value }))}
                            >
                              {param.options?.map((opt) => (
                                <option key={opt.value} value={opt.value}>{opt.labelDe ?? opt.label}</option>
                              ))}
                            </select>
                          )}
                          {param.type === 'text' && (
                            <input
                              type="text"
                              className="econ-params__input"
                              value={econParams[param.id] as string ?? param.default ?? ''}
                              placeholder={param.placeholder}
                              onChange={(e) => setEconParams(prev => ({ ...prev, [param.id]: e.target.value }))}
                            />
                          )}
                          {param.type === 'toggle' && (
                            <label className="econ-params__toggle">
                              <input
                                type="checkbox"
                                checked={econParams[param.id] != null ? !!econParams[param.id] : !!param.default}
                                onChange={(e) => setEconParams(prev => ({ ...prev, [param.id]: e.target.checked }))}
                              />
                              <span>{param.labelDe}</span>
                            </label>
                          )}
                          {param.type === 'variable' && (
                            <select
                              className="econ-params__select"
                              value={econParams[param.id] as string ?? ''}
                              onChange={(e) => setEconParams(prev => ({ ...prev, [param.id]: e.target.value }))}
                            >
                              <option value="">Variable wählen...</option>
                              {selectedColumns.map((col) => (
                                <option key={col.id} value={col.label}>{col.label}</option>
                              ))}
                            </select>
                          )}
                          {param.type === 'multiVariable' && (() => {
                            const selected = new Set(
                              String(econParams[param.id] ?? '').split(',').map(s => s.trim()).filter(Boolean)
                            );
                            const allLabels = selectedColumns.map(c => c.label);
                            const allSelected = allLabels.length > 0 && allLabels.every(l => selected.has(l));
                            const toggleVar = (label: string) => {
                              const next = new Set(selected);
                              if (next.has(label)) next.delete(label); else next.add(label);
                              setEconParams(prev => ({ ...prev, [param.id]: Array.from(next).join(', ') }));
                            };
                            const toggleAll = () => {
                              const val = allSelected ? '' : allLabels.join(', ');
                              setEconParams(prev => ({ ...prev, [param.id]: val }));
                            };
                            const invertSelection = () => {
                              const inverted = allLabels.filter(l => !selected.has(l));
                              setEconParams(prev => ({ ...prev, [param.id]: inverted.join(', ') }));
                            };
                            return (
                              <div className="econ-params__multi-var">
                                <div className="econ-params__multi-var-actions">
                                  <button type="button" className="econ-params__multi-var-action" onClick={toggleAll}>
                                    {allSelected ? 'Keine' : 'Alle'}
                                  </button>
                                  <button type="button" className="econ-params__multi-var-action" onClick={invertSelection}>
                                    Invertieren
                                  </button>
                                  <span className="econ-params__multi-var-count">{selected.size}/{allLabels.length}</span>
                                </div>
                                <div className="econ-params__multi-var-list">
                                  {selectedColumns.map((col) => (
                                    <label key={col.id} className={`econ-params__multi-var-item${selected.has(col.label) ? ' econ-params__multi-var-item--active' : ''}`}>
                                      <input
                                        type="checkbox"
                                        checked={selected.has(col.label)}
                                        onChange={() => toggleVar(col.label)}
                                      />
                                      <span>{col.label}</span>
                                    </label>
                                  ))}
                                  {selectedColumns.length === 0 && (
                                    <span className="econ-params__multi-var-empty">Variablen links auswählen</span>
                                  )}
                                </div>
                              </div>
                            );
                          })()}
                        </div>
                      );
                    })}
                  </div>

                  {/* ── Comparison Slot Builder (econ-100) ── */}
                  {selectedEconToolId === 'econ-100' && (() => {
                    const SLOT_MODELS = [
                      { value: 'tangency', label: 'Tangency (Max Sharpe)' },
                      { value: 'mvp', label: 'MVP (Min. Varianz)' },
                      { value: 'riskparity', label: 'Risk Parity' },
                      { value: 'equalweight', label: 'Gleichgewichtet' },
                      { value: 'maxdiv', label: 'Max. Diversifikation' },
                      { value: 'blacklitterman', label: 'Black-Litterman' },
                    ];
                    const SLOT_METHODS = [
                      { value: 'analytical', label: 'Analytisch' },
                      { value: 'gradient', label: 'Gradient' },
                      { value: 'montecarlo', label: 'Monte Carlo' },
                      { value: 'ratiosmart', label: 'Score+Gradient (Smart)' },
                      { value: 'bruteforce', label: 'Brute Force' },
                      { value: 'smartbruteforce', label: 'Smart Brute Force' },
                    ];
                    type SlotEntry = { model: string; method: string; label?: string };
                    let currentSlots: SlotEntry[];
                    try {
                      const raw = String(econParams.comparisonSlots ?? '').trim();
                      currentSlots = raw && raw !== '[]' ? JSON.parse(raw) as SlotEntry[] : [];
                      if (!Array.isArray(currentSlots)) currentSlots = [];
                    } catch { currentSlots = []; }

                    const setSlots = (next: SlotEntry[]) =>
                      setEconParams(prev => ({ ...prev, comparisonSlots: JSON.stringify(next) }));

                    const addSlot = () => setSlots([...currentSlots, { model: 'tangency', method: 'analytical' }]);
                    const removeSlot = (idx: number) => setSlots(currentSlots.filter((_, i) => i !== idx));
                    const updateSlot = (idx: number, field: keyof SlotEntry, val: string) => {
                      const next = currentSlots.map((s, i) => i === idx ? { ...s, [field]: val } : s);
                      setSlots(next);
                    };
                    const loadDefaults = () => setSlots([
                      { model: 'tangency', method: 'analytical' },
                      { model: 'mvp', method: 'analytical' },
                      { model: 'riskparity', method: 'analytical' },
                      { model: 'equalweight', method: 'analytical' },
                      { model: 'maxdiv', method: 'gradient' },
                      { model: 'blacklitterman', method: 'analytical' },
                    ]);
                    const loadFullComparison = () => setSlots([
                      { model: 'tangency', method: 'analytical' },
                      { model: 'tangency', method: 'gradient' },
                      { model: 'tangency', method: 'ratiosmart' },
                      { model: 'mvp', method: 'analytical' },
                      { model: 'mvp', method: 'gradient' },
                      { model: 'riskparity', method: 'analytical' },
                      { model: 'equalweight', method: 'analytical' },
                      { model: 'maxdiv', method: 'gradient' },
                      { model: 'blacklitterman', method: 'analytical' },
                    ]);
                    const clearAll = () => setSlots([]);
                    // Check if any slot uses brute force methods
                    const hasBruteForce = currentSlots.some(s => s.method === 'bruteforce' || s.method === 'smartbruteforce');

                    return (
                      <div className="econ-params__slot-builder">
                        <div className="econ-params__slot-builder-header">
                          <span className="econ-params__label">Vergleichs-Slots ({currentSlots.length})</span>
                          <div className="econ-params__slot-builder-actions">
                            <button type="button" className="econ-params__multi-var-action" onClick={loadDefaults} title="Standard-Set laden (6 Modelle)">
                              Defaults
                            </button>
                            <button type="button" className="econ-params__multi-var-action" onClick={loadFullComparison} title="Vollständiger Vergleich (9 Slots, alle Methoden)">
                              Voll
                            </button>
                            <button type="button" className="econ-params__multi-var-action" onClick={clearAll} title="Alle Slots entfernen">
                              Reset
                            </button>
                          </div>
                        </div>
                        {currentSlots.length === 0 && (
                          <div className="econ-params__slot-empty">
                            Keine Slots definiert — Standard-Vergleich (5 Modelle) wird verwendet.
                          </div>
                        )}
                        <div className="econ-params__slot-list">
                          {currentSlots.map((slot, idx) => (
                            <div key={idx} className="econ-params__slot-row">
                              <span className="econ-params__slot-index">{idx + 1}.</span>
                              <select
                                className="econ-params__select econ-params__slot-model"
                                value={slot.model}
                                onChange={(e) => updateSlot(idx, 'model', e.target.value)}
                              >
                                {SLOT_MODELS.map(m => <option key={m.value} value={m.value}>{m.label}</option>)}
                              </select>
                              <select
                                className="econ-params__select econ-params__slot-method"
                                value={slot.method}
                                onChange={(e) => updateSlot(idx, 'method', e.target.value)}
                              >
                                {SLOT_METHODS.map(m => <option key={m.value} value={m.value}>{m.label}</option>)}
                              </select>
                              <button
                                type="button"
                                className="econ-params__slot-remove"
                                onClick={() => removeSlot(idx)}
                                title="Slot entfernen"
                              >
                                x
                              </button>
                            </div>
                          ))}
                        </div>
                        <button type="button" className="econ-params__slot-add" onClick={addSlot}>
                          + Slot hinzufügen
                        </button>
                        {/* Brute Force Parameters — shown when any slot uses BF/SBF */}
                        {hasBruteForce && (
                          <div className="econ-params__bf-section" style={{ marginTop: 8, padding: '6px 8px', background: 'var(--bg-tertiary)', borderRadius: 4, fontSize: 12 }}>
                            <div style={{ fontWeight: 600, marginBottom: 4, color: 'var(--text-primary)' }}>Brute Force Parameter</div>
                            <label className="econ-params__field" style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                              <span style={{ minWidth: 120, color: 'var(--text-secondary)' }}>Schrittweite</span>
                              <input type="number" className="econ-params__input" value={Number(econParams.stepSize ?? 0.1)} min={0.01} max={0.5} step={0.01}
                                onChange={(e) => setEconParams(prev => ({ ...prev, stepSize: parseFloat(e.target.value) || 0.1 }))}
                                style={{ width: 70 }} />
                            </label>
                            <label className="econ-params__field" style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                              <span style={{ minWidth: 120, color: 'var(--text-secondary)' }}>Max. Kombinationen</span>
                              <input type="number" className="econ-params__input" value={Number(econParams.maxCombinations ?? 2000000)} min={100000} max={50000000} step={100000}
                                onChange={(e) => setEconParams(prev => ({ ...prev, maxCombinations: parseInt(e.target.value) || 2000000 }))}
                                style={{ width: 110 }} />
                            </label>
                            <label className="econ-params__field" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                              <span style={{ minWidth: 120, color: 'var(--text-secondary)' }}>Eingriffsstärke (Smart)</span>
                              <input type="number" className="econ-params__input" value={Number(econParams.smartIntervention ?? 5)} min={1} max={10} step={1}
                                onChange={(e) => setEconParams(prev => ({ ...prev, smartIntervention: parseInt(e.target.value) || 5 }))}
                                style={{ width: 50 }} />
                              <span style={{ color: 'var(--text-muted)', fontSize: 10 }}>1–10</span>
                            </label>
                          </div>
                        )}
                      </div>
                    );
                  })()}

                  {/* ── Brute Force Estimation Banner ── */}
                  {bruteForceEstimate && (
                    <div className={`econ-params__bf-estimate ${bruteForceEstimate.exceeds ? 'econ-params__bf-estimate--warning' : 'econ-params__bf-estimate--ok'}`}>
                      <div className="econ-params__bf-estimate-row">
                        <span>📊 Geschätzte Kombinationen:</span>
                        <strong>~{bruteForceEstimate.estCombs.toLocaleString('de-DE')}</strong>
                      </div>
                      <div className="econ-params__bf-estimate-row">
                        <span>⏱ Geschätzte Dauer:</span>
                        <strong>~{bruteForceEstimate.estMs < 1000
                          ? `${Math.round(bruteForceEstimate.estMs)} ms`
                          : bruteForceEstimate.estMs < 60_000
                            ? `${(bruteForceEstimate.estMs / 1000).toFixed(1)} s`
                            : `${(bruteForceEstimate.estMs / 60_000).toFixed(1)} min`
                        }</strong>
                      </div>
                      {bruteForceEstimate.exceeds && (
                        <div className="econ-params__bf-estimate-warn">
                          [!!] Überschreitet Limit von {bruteForceEstimate.maxCombs.toLocaleString('de-DE')} — Schrittweite erhöhen oder Limit anpassen
                        </div>
                      )}
                    </div>
                  )}
                  <button
                    className="analysis__run-btn analysis__run-btn--full"
                    onClick={runEconAnalysis}
                    disabled={econRunning}
                  >
                    {econRunning
                      ? `⏳ Berechnung… ${(econElapsed / 1000).toFixed(1)}s`
                      : `▶ ${selectedEconTool.labelDe} berechnen`}
                  </button>
                  {econRunning && (
                    <div className="analysis__progress-bar">
                      <div className="analysis__progress-bar-fill analysis__progress-bar-fill--indeterminate" />
                    </div>
                  )}
                </div>
              )}

              {/* Cross-Dataset Variable Selector */}
              <CrossDatasetVariableSelector
                datasets={datasets}
                selectedKeys={selectedVarKeys}
                onSelectionChange={setSelectedVarKeys}
                primaryDatasetId={primaryDatasetId}
                activeMethod={activeMethodId}
                methodOptions={{
                  partialControlCount,
                  canonicalSet1Size,
                }}
              />

              {/* Quick Overview Panel */}
              <DatasetQuickOverview
                datasets={datasets}
                primaryDatasetId={primaryDatasetId}
                onSelectDataset={setPrimaryDatasetId}
              />

              {/* Merge Strategy & Info (when cross-dataset) */}
              {mergedData.sourceDatasets.length > 1 && (
                <div className="analysis__merge-info">
                  <div className="analysis__merge-info-header">
                    <span className="analysis__merge-info-icon">&#x2194;</span>
                    Cross-Dataset Merge
                    <InfoTip title="Cross-Dataset Merge" text={STAT_INFO.crossDatasetMergeGuide} />
                  </div>
                  <div className="analysis__merge-strategy-picker">
                    {(Object.keys(FILL_STRATEGY_LABELS) as FillStrategy[]).map((fs) => (
                      <button
                        key={fs}
                        className={`analysis__merge-strategy-btn ${fillStrategy === fs ? 'analysis__merge-strategy-btn--active' : ''}`}
                        onClick={() => setFillStrategy(fs)}
                        title={FILL_STRATEGY_LABELS[fs].description}
                      >
                        {FILL_STRATEGY_LABELS[fs].label}
                      </button>
                    ))}
                  </div>
                  <span className="analysis__merge-info-rows">
                    {mergedData.rowCount} rows · {mergedData.strategy}
                    {mergedData.fillStrategy && mergedData.fillStrategy !== 'inner' && ` (${FILL_STRATEGY_LABELS[mergedData.fillStrategy].label})`}
                  </span>
                </div>
              )}

              {/* Mapping Inspector Button */}
              {selectedVarKeys.size >= 2 && (
                <button
                  className="analysis__mapping-btn"
                  onClick={() => setShowMappingInspector(true)}
                  title="Variablen-Mapping inspizieren: Datentabelle, Chart, Plausibilitätsprüfung"
                >
                  <span className="analysis__mapping-btn-icon">&#x1F50D;</span>
                  Data Mapping Inspector
                </button>
              )}

              {/* Run Button (bottom) */}
              {activeMethodId && (
                <button
                  className="analysis__run-btn analysis__run-btn--full"
                  onClick={runAnalysis}
                  disabled={!canRun}
                >
                  {canRun
                    ? `\u25b6 Run ${ANALYSIS_METHODS.find((m) => m.id === activeMethodId)?.label}`
                    : activeMethod && selectedColumns.length < activeMethod.minVars
                      ? `Select at least ${activeMethod.minVars} variable(s)`
                      : 'Select variables to analyze'}
                </button>
              )}

              {/* Data summary */}
              <div className="data-quality">
                <span className="data-quality__badge data-quality__badge--good">
                  {mergedData.rowCount > 0 ? `${mergedData.rowCount} rows` : 'No data'}
                </span>
                <span className="data-quality__badge data-quality__badge--good">
                  {selectedColumns.length} selected
                </span>
                <span className="data-quality__badge">
                  {datasets.length} datasets loaded
                </span>
              </div>

              {/* Export Dataset Button */}
              {selectedColumns.length > 0 && mergedData.rowCount > 0 && (
                <button
                  className="analysis__mapping-btn"
                  onClick={exportMergedDataset}
                  title="Export merged dataset as CSV and save to Results"
                  style={{ marginTop: 4 }}
                >
                  <span className="analysis__mapping-btn-icon">&#x1F4E5;</span>
                  Export Dataset to Results
                </button>
              )}
            </>
          ) : (
            <div className="analysis__empty" style={{ padding: 'var(--space-md)' }}>
              <p className="analysis__empty-text">Loading datasets...</p>
            </div>
          )}
        </div>
      </aside>

      {/* Data Mapping Inspector Overlay */}
      {showMappingInspector && (
        <DataMappingInspector
          datasets={datasets}
          selectedKeys={selectedVarKeys}
          fillStrategy={fillStrategy}
          onFillStrategyChange={setFillStrategy}
          onClose={() => setShowMappingInspector(false)}
        />
      )}

      {/* Import Data Dialog Overlay */}
      {showImportDialog && (
        <ImportDataDialog
          onClose={() => setShowImportDialog(false)}
          onImport={(ds) => {
            addImportedDataset(ds);
            setPrimaryDatasetId(ds.id);
            setShowImportDialog(false);
          }}
        />
      )}

      {/* Save toast notification */}
      {saveToast && (
        <div className="analysis__save-toast">{saveToast}</div>
      )}
    </div>
  );
};
