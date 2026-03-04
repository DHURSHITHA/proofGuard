import React, { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Box,
  Card,
  CardContent,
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
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import MainShell from '../components/layout/MainShell';
import api from '../utils/api';

const CARD_SX = {
  backgroundColor: 'rgba(15, 23, 42, 0.8)',
  border: '1px solid rgba(148, 163, 184, 0.2)',
  height: '100%',
};

const riskColors = {
  low: '#22c55e',
  medium: '#f59e0b',
  high: '#ef4444',
};

const trendData = [
  { day: 'Mon', low: 120, medium: 20, high: 5 },
  { day: 'Tue', low: 100, medium: 30, high: 7 },
  { day: 'Wed', low: 90, medium: 40, high: 10 },
  { day: 'Thu', low: 80, medium: 50, high: 15 },
  { day: 'Fri', low: 95, medium: 35, high: 12 },
];

const productRiskData = [
  { category: 'Electronics', riskScore: 85 },
  { category: 'Machinery', riskScore: 65 },
  { category: 'Textiles', riskScore: 30 },
  { category: 'Chemicals', riskScore: 75 },
];

const tradeValueRiskData = [
  { range: '0-10k', cases: 4 },
  { range: '10k-50k', cases: 10 },
  { range: '50k-200k', cases: 18 },
  { range: '200k+', cases: 6 },
];

const anomalyBreakdownData = [
  { type: 'Price Manipulation', count: 12 },
  { type: 'Suspicious Route', count: 6 },
  { type: 'Volume Spike', count: 8 },
  { type: 'Duplicate Invoice', count: 4 },
];

const deviationRows = [
  { product: 'Electronics', marketPrice: 1000, declaredPrice: 1500, deviation: 50 },
  { product: 'Machinery', marketPrice: 5000, declaredPrice: 3000, deviation: -40 },
  { product: 'Chemicals', marketPrice: 800, declaredPrice: 1200, deviation: 33 },
];

function formatMoney(amount) {
  return `$${amount.toLocaleString()}`;
}

function formatDeviation(value) {
  return `${value > 0 ? '+' : ''}${value}%`;
}

function RiskAnalyticsPage() {
  const [summary, setSummary] = useState(null);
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
      } catch (err) {
        if (!mounted) return;
        setError(err?.response?.data?.message || 'Failed to load risk analytics.');
      } finally {
        if (mounted) setLoading(false);
      }
    }

    load();
    return () => {
      mounted = false;
    };
  }, [search]);

  const distribution = summary?.riskDistribution || { low: 50, medium: 20, high: 30 };
  const riskDistributionData = useMemo(
    () => [
      { name: 'Low Risk', value: distribution.low || 0, color: riskColors.low, key: 'low' },
      { name: 'Medium Risk', value: distribution.medium || 0, color: riskColors.medium, key: 'medium' },
      { name: 'High Risk', value: distribution.high || 0, color: riskColors.high, key: 'high' },
    ],
    [distribution.high, distribution.low, distribution.medium]
  );

  return (
    <MainShell onSearch={setSearch}>
      <Stack spacing={2}>
        {error && <Alert severity="error">{error}</Alert>}

        <Card sx={CARD_SX}>
          <CardContent>
            <Typography variant="h6" sx={{ color: '#f8fafc', mb: 0.5 }}>
              Risk Distribution
            </Typography>
            <Typography variant="body2" sx={{ color: '#94a3b8', mb: 2 }}>
              Low / Medium / High split across analyzed trade transactions
            </Typography>

            {loading ? (
              <Typography sx={{ color: '#cbd5e1' }}>Loading risk distribution...</Typography>
            ) : (
              <Grid container spacing={2} alignItems="center">
                <Grid item xs={12} md={7}>
                  <Stack spacing={1.6}>
                    {riskDistributionData.map((item) => (
                      <Box key={item.key}>
                        <Stack direction="row" justifyContent="space-between" sx={{ mb: 0.5 }}>
                          <Typography variant="body2" sx={{ color: '#e2e8f0' }}>
                            {item.name}
                          </Typography>
                          <Typography variant="body2" sx={{ color: '#cbd5e1' }}>
                            {item.value}%
                          </Typography>
                        </Stack>
                        <LinearProgress
                          variant="determinate"
                          value={item.value}
                          sx={{
                            height: 10,
                            borderRadius: 999,
                            backgroundColor: 'rgba(148, 163, 184, 0.2)',
                            '& .MuiLinearProgress-bar': { backgroundColor: item.color },
                          }}
                        />
                      </Box>
                    ))}
                  </Stack>
                </Grid>

                <Grid item xs={12} md={5}>
                  <Box sx={{ width: '100%', height: 220 }}>
                    <ResponsiveContainer>
                      <PieChart>
                        <Pie
                          data={riskDistributionData}
                          dataKey="value"
                          nameKey="name"
                          cx="50%"
                          cy="50%"
                          innerRadius={52}
                          outerRadius={82}
                        >
                          {riskDistributionData.map((entry) => (
                            <Cell key={entry.name} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip
                          formatter={(value) => [`${value}%`, 'Share']}
                          contentStyle={{
                            backgroundColor: '#0f172a',
                            border: '1px solid rgba(148, 163, 184, 0.25)',
                            color: '#f8fafc',
                          }}
                        />
                        <Legend />
                      </PieChart>
                    </ResponsiveContainer>
                  </Box>
                </Grid>
              </Grid>
            )}
          </CardContent>
        </Card>

        <Card sx={CARD_SX}>
          <CardContent>
            <Typography variant="h6" sx={{ color: '#f8fafc', mb: 2 }}>
              Risk Trend Over Time
            </Typography>
            <Box sx={{ width: '100%', height: 300 }}>
              <ResponsiveContainer>
                <LineChart data={trendData}>
                  <CartesianGrid stroke="rgba(148,163,184,0.2)" strokeDasharray="3 3" />
                  <XAxis dataKey="day" stroke="#94a3b8" />
                  <YAxis stroke="#94a3b8" />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0f172a',
                      border: '1px solid rgba(148, 163, 184, 0.25)',
                      color: '#f8fafc',
                    }}
                  />
                  <Legend />
                  <Line type="monotone" dataKey="low" name="Low Risk" stroke={riskColors.low} strokeWidth={2.6} />
                  <Line
                    type="monotone"
                    dataKey="medium"
                    name="Medium Risk"
                    stroke={riskColors.medium}
                    strokeWidth={2.6}
                  />
                  <Line type="monotone" dataKey="high" name="High Risk" stroke={riskColors.high} strokeWidth={2.6} />
                </LineChart>
              </ResponsiveContainer>
            </Box>
          </CardContent>
        </Card>

        <Grid container spacing={2}>
          <Grid item xs={12} lg={6}>
            <Card sx={CARD_SX}>
              <CardContent>
                <Typography variant="h6" sx={{ color: '#f8fafc', mb: 2 }}>
                  Risk by Product Category
                </Typography>
                <Box sx={{ width: '100%', height: 280 }}>
                  <ResponsiveContainer>
                    <BarChart data={productRiskData} layout="vertical" margin={{ left: 20 }}>
                      <CartesianGrid stroke="rgba(148,163,184,0.2)" strokeDasharray="3 3" />
                      <XAxis type="number" stroke="#94a3b8" domain={[0, 100]} />
                      <YAxis type="category" dataKey="category" stroke="#cbd5e1" width={95} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#0f172a',
                          border: '1px solid rgba(148, 163, 184, 0.25)',
                          color: '#f8fafc',
                        }}
                      />
                      <Bar dataKey="riskScore" fill="#22d3ee" radius={[0, 6, 6, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </Box>
              </CardContent>
            </Card>
          </Grid>

          <Grid item xs={12} lg={6}>
            <Card sx={CARD_SX}>
              <CardContent>
                <Typography variant="h6" sx={{ color: '#f8fafc', mb: 2 }}>
                  Risk by Trade Value
                </Typography>
                <Box sx={{ width: '100%', height: 280 }}>
                  <ResponsiveContainer>
                    <BarChart data={tradeValueRiskData}>
                      <CartesianGrid stroke="rgba(148,163,184,0.2)" strokeDasharray="3 3" />
                      <XAxis dataKey="range" stroke="#94a3b8" />
                      <YAxis stroke="#94a3b8" />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#0f172a',
                          border: '1px solid rgba(148, 163, 184, 0.25)',
                          color: '#f8fafc',
                        }}
                      />
                      <Bar dataKey="cases" fill="#38bdf8" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </Box>
              </CardContent>
            </Card>
          </Grid>
        </Grid>

        <Card sx={CARD_SX}>
          <CardContent>
            <Typography variant="h6" sx={{ color: '#f8fafc', mb: 2 }}>
              Anomaly Type Breakdown
            </Typography>
            <Box sx={{ width: '100%', height: 300 }}>
              <ResponsiveContainer>
                <PieChart>
                  <Pie
                    data={anomalyBreakdownData}
                    dataKey="count"
                    nameKey="type"
                    cx="50%"
                    cy="50%"
                    outerRadius={102}
                    label
                  >
                    {anomalyBreakdownData.map((entry, index) => {
                      const colors = ['#22d3ee', '#f59e0b', '#fb7185', '#34d399'];
                      return <Cell key={entry.type} fill={colors[index % colors.length]} />;
                    })}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0f172a',
                      border: '1px solid rgba(148, 163, 184, 0.25)',
                      color: '#f8fafc',
                    }}
                  />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </Box>
          </CardContent>
        </Card>

        <Card sx={CARD_SX}>
          <CardContent>
            <Typography variant="h6" sx={{ color: '#f8fafc', mb: 2 }}>
              Price Deviation Analysis
            </Typography>
            <TableContainer>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell sx={{ color: '#94a3b8', borderColor: 'rgba(148,163,184,0.2)' }}>
                      Product
                    </TableCell>
                    <TableCell sx={{ color: '#94a3b8', borderColor: 'rgba(148,163,184,0.2)' }}>
                      Market Price
                    </TableCell>
                    <TableCell sx={{ color: '#94a3b8', borderColor: 'rgba(148,163,184,0.2)' }}>
                      Declared Price
                    </TableCell>
                    <TableCell sx={{ color: '#94a3b8', borderColor: 'rgba(148,163,184,0.2)' }}>
                      Deviation %
                    </TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {deviationRows.map((row) => {
                    const isCritical = Math.abs(row.deviation) > 30;
                    return (
                      <TableRow
                        key={row.product}
                        sx={{
                          backgroundColor: isCritical ? 'rgba(220, 38, 38, 0.14)' : 'transparent',
                        }}
                      >
                        <TableCell sx={{ color: '#e2e8f0', borderColor: 'rgba(148,163,184,0.15)' }}>
                          {row.product}
                        </TableCell>
                        <TableCell sx={{ color: '#e2e8f0', borderColor: 'rgba(148,163,184,0.15)' }}>
                          {formatMoney(row.marketPrice)}
                        </TableCell>
                        <TableCell sx={{ color: '#e2e8f0', borderColor: 'rgba(148,163,184,0.15)' }}>
                          {formatMoney(row.declaredPrice)}
                        </TableCell>
                        <TableCell
                          sx={{
                            color: isCritical ? '#f87171' : '#e2e8f0',
                            borderColor: 'rgba(148,163,184,0.15)',
                            fontWeight: isCritical ? 700 : 500,
                          }}
                        >
                          {formatDeviation(row.deviation)}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </TableContainer>
          </CardContent>
        </Card>
      </Stack>
    </MainShell>
  );
}

export default RiskAnalyticsPage;
