import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Grid,
  LinearProgress,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded';
import HubRoundedIcon from '@mui/icons-material/HubRounded';
import MemoryRoundedIcon from '@mui/icons-material/MemoryRounded';
import SyncRoundedIcon from '@mui/icons-material/SyncRounded';
import ReceiptLongRoundedIcon from '@mui/icons-material/ReceiptLongRounded';
import TrendingUpRoundedIcon from '@mui/icons-material/TrendingUpRounded';
import {
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import MainShell from '../components/layout/MainShell';
import api from '../utils/api';

const tradeActivityData = [
  { day: 'Mon', trades: 120 },
  { day: 'Tue', trades: 140 },
  { day: 'Wed', trades: 100 },
  { day: 'Thu', trades: 170 },
  { day: 'Fri', trades: 90 },
  { day: 'Sat', trades: 60 },
  { day: 'Sun', trades: 80 },
];

function getRiskLevel(score) {
  if (score >= 70) return 'High';
  if (score >= 40) return 'Medium';
  return 'Low';
}

function formatAmount(amount) {
  if (typeof amount !== 'number' || Number.isNaN(amount)) return '--';
  if (amount >= 1_000_000) return `$${(amount / 1_000_000).toFixed(1)}M`;
  if (amount >= 1_000) return `$${(amount / 1_000).toFixed(1)}K`;
  return `$${amount.toLocaleString()}`;
}

function formatTxnTime(value) {
  if (!value) return '--';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '--';
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
}

function DashboardPage() {
  const navigate = useNavigate();
  const [summary, setSummary] = useState(null);
  const [recentHighRisk, setRecentHighRisk] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');

  useEffect(() => {
    let mounted = true;

    async function load() {
      setLoading(true);
      setError('');
      try {
        const res = await api.get('/api/dashboard/overview', {
          params: { q: search || undefined },
        });
        if (!mounted) return;
        setSummary(res.data.summary);
        setRecentHighRisk((res.data.topHighRisk || []).slice(0, 5));
      } catch (err) {
        if (!mounted) return;
        setError(err?.response?.data?.message || 'Failed to load dashboard.');
      } finally {
        if (mounted) setLoading(false);
      }
    }

    load();
    return () => {
      mounted = false;
    };
  }, [search]);

  const handleDashboardUpdate = (payload) => {
    if (payload?.summary) {
      setSummary(payload.summary);
    }
    if (Array.isArray(payload?.topHighRisk)) {
      setRecentHighRisk(payload.topHighRisk.slice(0, 5));
    }
  };

  const totalTradesToday = summary?.totalTradesToday ?? 0;
  const anomaliesToday = summary?.anomaliesToday ?? 0;
  const highRiskToday = summary?.highRiskToday ?? 0;
  const riskScore = summary?.riskDistribution
    ? Math.round(
        summary.riskDistribution.low * 0.2 +
          summary.riskDistribution.medium * 0.6 +
          summary.riskDistribution.high * 0.9
      )
    : 72;
  const riskLabel = riskScore >= 75 ? 'High Risk' : riskScore >= 45 ? 'Moderate Risk' : 'Low Risk';

  const metrics = useMemo(
    () => [
      {
        title: 'Total Trades Today',
        value: totalTradesToday,
        subText: '\u2191 +18% vs yesterday',
        icon: <TrendingUpRoundedIcon sx={{ color: '#34d399' }} />,
      },
      {
        title: 'Anomalies Detected',
        value: anomaliesToday,
        subText: '+2 since yesterday',
        icon: <HubRoundedIcon sx={{ color: '#f59e0b' }} />,
      },
      {
        title: 'High Risk Alerts',
        value: highRiskToday,
        subText: `${highRiskToday} alerts`,
        icon: <CheckCircleRoundedIcon sx={{ color: '#fb7185' }} />,
      },
    ],
    [anomaliesToday, highRiskToday, totalTradesToday]
  );

  const insightItems = [
    'Unusual spike detected in China -> UAE route',
    'Electronics exports showing abnormal price variance',
    '3 companies flagged for repeated anomalies',
  ];
  const displayRows = recentHighRisk.slice(0, 5);

  return (
    <MainShell onSearch={setSearch} onDashboardUpdate={handleDashboardUpdate}>
      <Stack spacing={2}>
        {error && <Alert severity="error">{error}</Alert>}

        <Grid container spacing={2}>
          {metrics.map((metric) => (
            <Grid item xs={12} sm={6} md={4} key={metric.title}>
              <Card
                sx={{
                  height: '100%',
                  backgroundColor: 'rgba(15, 23, 42, 0.8)',
                  border: '1px solid rgba(148, 163, 184, 0.2)',
                }}
              >
                <CardContent>
                  <Stack direction="row" justifyContent="space-between" alignItems="center">
                    <Typography variant="subtitle2" color="rgba(226,232,240,0.85)">
                      {metric.title}
                    </Typography>
                    {metric.icon}
                  </Stack>
                  <Typography variant="h4" sx={{ mt: 1, color: '#f8fafc' }}>
                    {loading ? '--' : metric.value}
                  </Typography>
                  <Typography variant="body2" sx={{ color: 'rgba(148,163,184,0.95)', mt: 0.5 }}>
                    {metric.subText}
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>

        <Card
          sx={{
            backgroundColor: 'rgba(15, 23, 42, 0.8)',
            border: '1px solid rgba(148, 163, 184, 0.2)',
          }}
        >
          <CardContent>
            <Typography variant="h6" sx={{ color: '#f8fafc', mb: 2 }}>
              Trade Activity Trend (Last 7 Days)
            </Typography>
            <Box sx={{ width: '100%', height: 280 }}>
              <ResponsiveContainer>
                <LineChart data={tradeActivityData}>
                  <XAxis dataKey="day" stroke="#94a3b8" />
                  <YAxis stroke="#94a3b8" />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0f172a',
                      border: '1px solid rgba(148, 163, 184, 0.25)',
                      color: '#f8fafc',
                    }}
                  />
                  <Line
                    type="monotone"
                    dataKey="trades"
                    stroke="#22d3ee"
                    strokeWidth={3}
                    dot={{ r: 4 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </Box>
          </CardContent>
        </Card>

        <Grid container spacing={2}>
          <Grid item xs={12} lg={5}>
            <Card
              sx={{
                height: '100%',
                backgroundColor: 'rgba(15, 23, 42, 0.8)',
                border: '1px solid rgba(148, 163, 184, 0.2)',
              }}
            >
              <CardContent>
                <Typography variant="h6" sx={{ color: '#f8fafc', mb: 2 }}>
                  Global Trade Risk Score
                </Typography>
                <Stack direction="row" spacing={3} alignItems="center">
                  <Box sx={{ position: 'relative', display: 'inline-flex' }}>
                    <CircularProgress
                      variant="determinate"
                      value={riskScore}
                      size={130}
                      thickness={5}
                      sx={{ color: riskScore >= 70 ? '#fb7185' : '#f59e0b' }}
                    />
                    <Box
                      sx={{
                        top: 0,
                        left: 0,
                        bottom: 0,
                        right: 0,
                        position: 'absolute',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <Typography variant="h6" sx={{ color: '#f8fafc' }}>
                        {riskScore}
                      </Typography>
                    </Box>
                  </Box>
                  <Box sx={{ minWidth: 180 }}>
                    <Typography variant="h5" sx={{ color: '#f8fafc', mb: 0.5 }}>
                      {riskScore} / 100
                    </Typography>
                    <Chip
                      label={riskLabel}
                      color={riskScore >= 70 ? 'error' : 'warning'}
                      size="small"
                      sx={{ mb: 2 }}
                    />
                    <LinearProgress
                      variant="determinate"
                      value={riskScore}
                      sx={{
                        height: 8,
                        borderRadius: 4,
                        backgroundColor: 'rgba(148, 163, 184, 0.2)',
                      }}
                    />
                  </Box>
                </Stack>
              </CardContent>
            </Card>
          </Grid>

          <Grid item xs={12} lg={7}>
            <Card
              sx={{
                height: '100%',
                backgroundColor: 'rgba(15, 23, 42, 0.8)',
                border: '1px solid rgba(148, 163, 184, 0.2)',
              }}
            >
              <CardContent>
                <Typography variant="h6" sx={{ color: '#f8fafc', mb: 2 }}>
                  AI Insights
                </Typography>
                <Stack spacing={1.5}>
                  {insightItems.map((item) => (
                    <Stack key={item} direction="row" spacing={1} alignItems="flex-start">
                      <Box
                        sx={{
                          width: 8,
                          height: 8,
                          borderRadius: '50%',
                          mt: '0.45rem',
                          backgroundColor: '#22d3ee',
                          flexShrink: 0,
                        }}
                      />
                      <Typography variant="body2" sx={{ color: 'rgba(226,232,240,0.95)' }}>
                        {item}
                      </Typography>
                    </Stack>
                  ))}
                </Stack>
              </CardContent>
            </Card>
          </Grid>
        </Grid>

        <Card
          sx={{
            backgroundColor: 'rgba(15, 23, 42, 0.8)',
            border: '1px solid rgba(148, 163, 184, 0.2)',
          }}
        >
          <CardContent>
            <Typography variant="h6" sx={{ color: '#f8fafc', mb: 2 }}>
              Recent High Risk Transactions
            </Typography>
            <TableContainer>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell sx={{ color: '#94a3b8', borderColor: 'rgba(148,163,184,0.2)' }}>
                      Time
                    </TableCell>
                    <TableCell sx={{ color: '#94a3b8', borderColor: 'rgba(148,163,184,0.2)' }}>
                      Exporter
                    </TableCell>
                    <TableCell sx={{ color: '#94a3b8', borderColor: 'rgba(148,163,184,0.2)' }}>
                      Importer
                    </TableCell>
                    <TableCell sx={{ color: '#94a3b8', borderColor: 'rgba(148,163,184,0.2)' }}>
                      Amount
                    </TableCell>
                    <TableCell sx={{ color: '#94a3b8', borderColor: 'rgba(148,163,184,0.2)' }}>
                      Risk Level
                    </TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {!displayRows.length ? (
                    <TableRow>
                      <TableCell
                        colSpan={5}
                        sx={{ color: '#64748b', borderColor: 'rgba(148,163,184,0.15)' }}
                      >
                        {loading ? 'Loading transactions...' : 'No flagged activity yet'}
                      </TableCell>
                    </TableRow>
                  ) : (
                    displayRows.map((row) => {
                      const riskLevel = getRiskLevel(row.riskScore);

                      return (
                        <TableRow key={row._id}>
                          <TableCell sx={{ color: '#e2e8f0', borderColor: 'rgba(148,163,184,0.15)' }}>
                            {formatTxnTime(row.date)}
                          </TableCell>
                          <TableCell sx={{ color: '#e2e8f0', borderColor: 'rgba(148,163,184,0.15)' }}>
                            {row.exporterName || row.customerName || '--'}
                          </TableCell>
                          <TableCell sx={{ color: '#e2e8f0', borderColor: 'rgba(148,163,184,0.15)' }}>
                            {row.importerName || row.route?.destination || '--'}
                          </TableCell>
                          <TableCell sx={{ color: '#e2e8f0', borderColor: 'rgba(148,163,184,0.15)' }}>
                            {formatAmount(row.amount)}
                          </TableCell>
                          <TableCell sx={{ borderColor: 'rgba(148,163,184,0.15)' }}>
                            <Chip
                              label={riskLevel}
                              size="small"
                              color={
                                riskLevel === 'High' ? 'error' : riskLevel === 'Medium' ? 'warning' : 'success'
                              }
                              variant="outlined"
                            />
                          </TableCell>
                        </TableRow>
                      );
                    })
                  )}
                </TableBody>
              </Table>
            </TableContainer>

            <Box sx={{ mt: 2 }}>
              <Button variant="outlined" onClick={() => navigate('/high-risk-transactions')}>
                View All High Risk Transactions
              </Button>
            </Box>
          </CardContent>
        </Card>

        <Card
          sx={{
            backgroundColor: 'rgba(15, 23, 42, 0.8)',
            border: '1px solid rgba(148, 163, 184, 0.2)',
          }}
        >
          <CardContent>
            <Typography variant="h6" sx={{ color: '#f8fafc', mb: 2 }}>
              System Status
            </Typography>
            <Grid container spacing={2}>
              <Grid item xs={12} sm={6} md={3}>
                <Stack direction="row" spacing={1} alignItems="center">
                  <MemoryRoundedIcon sx={{ color: '#22c55e' }} />
                  <Box>
                    <Typography variant="body2" sx={{ color: '#cbd5e1' }}>
                      AI Detection Engine
                    </Typography>
                    <Typography variant="caption" sx={{ color: '#22c55e' }}>
                      Running
                    </Typography>
                  </Box>
                </Stack>
              </Grid>
              <Grid item xs={12} sm={6} md={3}>
                <Stack direction="row" spacing={1} alignItems="center">
                  <HubRoundedIcon sx={{ color: '#22c55e' }} />
                  <Box>
                    <Typography variant="body2" sx={{ color: '#cbd5e1' }}>
                      Data Pipeline
                    </Typography>
                    <Typography variant="caption" sx={{ color: '#22c55e' }}>
                      Active
                    </Typography>
                  </Box>
                </Stack>
              </Grid>
              <Grid item xs={12} sm={6} md={3}>
                <Stack direction="row" spacing={1} alignItems="center">
                  <SyncRoundedIcon sx={{ color: '#22c55e' }} />
                  <Box>
                    <Typography variant="body2" sx={{ color: '#cbd5e1' }}>
                      Last Data Sync
                    </Typography>
                    <Typography variant="caption" sx={{ color: '#22c55e' }}>
                      3 minutes ago
                    </Typography>
                  </Box>
                </Stack>
              </Grid>
              <Grid item xs={12} sm={6} md={3}>
                <Stack direction="row" spacing={1} alignItems="center">
                  <ReceiptLongRoundedIcon sx={{ color: '#22c55e' }} />
                  <Box>
                    <Typography variant="body2" sx={{ color: '#cbd5e1' }}>
                      Transactions Processed Today
                    </Typography>
                    <Typography variant="caption" sx={{ color: '#22c55e' }}>
                      12,420
                    </Typography>
                  </Box>
                </Stack>
              </Grid>
            </Grid>
          </CardContent>
        </Card>
      </Stack>
    </MainShell>
  );
}

export default DashboardPage;
