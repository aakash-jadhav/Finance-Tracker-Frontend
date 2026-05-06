/**
 * Dashboard cards and charts: summary totals, monthly bar chart, expense donut by category.
 */
import { BarChart, DonutChart } from "@mantine/charts";
import {
  Box,
  Card,
  Group,
  SimpleGrid,
  Skeleton,
  Stack,
  Text,
  Title,
  useComputedColorScheme,
  useMantineTheme,
} from "@mantine/core";
import { useQuery } from "@tanstack/react-query";
import { fetchDashboard, listAllTransactions } from "../transactions/transactionsApi";

const MONTH_SHORT_NAMES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const CATEGORY_SEGMENT_COLORS = [
  "blue.6",
  "teal.6",
  "grape.6",
  "orange.6",
  "pink.6",
  "cyan.6",
  "lime.6",
  "violet.6",
  "red.6",
  "indigo.6",
];

/** Sums expense amounts per category for the donut chart (stable color assignment). */
function aggregateExpenseTotalsByCategory(
  transactions: { category: string; amount: number }[]
): { name: string; value: number; color: string }[] {
  const totals = new Map<string, number>();
  for (const t of transactions) {
    totals.set(t.category, (totals.get(t.category) ?? 0) + t.amount);
  }
  return [...totals.entries()]
    .map(([name, value], index) => ({
      name,
      value,
      color: CATEGORY_SEGMENT_COLORS[index % CATEGORY_SEGMENT_COLORS.length],
    }))
    .filter((d) => d.value > 0)
    .sort((a, b) => b.value - a.value);
}

/** Parses backend month keys (`YYYY-MM` or short name) into a 0–11 index for the fixed month axis. */
function getMonthIndex(monthValue: string): number {
  const month = monthValue.trim();
  const isoLikeMatch = month.match(/^(\d{4})-(\d{1,2})$/);
  if (isoLikeMatch) {
    const monthNumber = Number(isoLikeMatch[2]);
    if (monthNumber >= 1 && monthNumber <= 12) return monthNumber - 1;
  }

  const shortMonth = month.slice(0, 3).toLowerCase();
  return MONTH_SHORT_NAMES.findIndex((m) => m.toLowerCase() === shortMonth);
}

type DashboardPanelProps = { sessionKey: string };

/** Fetches `/dashboard/summary` and expense transactions, then renders Mantine charts. */
export default function DashboardPanel({ sessionKey }: DashboardPanelProps) {
  const theme = useMantineTheme();
  const colorScheme = useComputedColorScheme("light");
  const isDark = colorScheme === "dark";

  const { data, isPending: summaryPending, error } = useQuery({
    queryKey: ["dashboard", sessionKey],
    queryFn: fetchDashboard,
  });

  const {
    data: expenseTransactions,
    isPending: expenseBreakdownPending,
    error: expenseBreakdownError,
  } = useQuery({
    queryKey: ["transactions", "expense-by-category", sessionKey],
    queryFn: () => listAllTransactions({ type: "expense" }),
  });

  if (error) return <Text c="red">{(error as Error).message}</Text>;

  if (summaryPending || !data) {
    return (
      <Card withBorder radius="md" p="lg">
        <Title order={3} mb="md">
          Dashboard
        </Title>
        <SimpleGrid cols={{ base: 1, sm: 3 }} mb="lg">
          <Skeleton height={72} radius="md" />
          <Skeleton height={72} radius="md" />
          <Skeleton height={72} radius="md" />
        </SimpleGrid>
        <SimpleGrid cols={{ base: 1, lg: 2 }} spacing="lg">
          <Stack gap="sm">
            <Skeleton height={28} width={220} radius="sm" />
            <Skeleton height={260} radius="md" />
          </Stack>
          <Stack gap="sm">
            <Skeleton height={28} width={180} radius="sm" />
            <Skeleton height={260} radius="md" />
          </Stack>
        </SimpleGrid>
      </Card>
    );
  }

  const merged = MONTH_SHORT_NAMES.map((month) => ({ month, income: 0, expense: 0 }));
  for (const item of data.chart) {
    const monthIndex = getMonthIndex(item.month);
    if (monthIndex < 0) continue;
    merged[monthIndex][item.type] += item.total;
  }

  const expenseByCategory = expenseTransactions ? aggregateExpenseTotalsByCategory(expenseTransactions) : [];

  return (
    <Card withBorder radius="md" p="lg">
      <Title order={3} mb="md">
        Dashboard
      </Title>
      <SimpleGrid cols={{ base: 1, sm: 3 }} mb="lg">
        <Card withBorder>
          <Text fw={700} size="sm">
            Income
          </Text>
          <Text size="xl" fw={700} lh={1.2}>
            {`₹${data.totals.income.toFixed(2)}`}
          </Text>
        </Card>
        <Card withBorder>
          <Text fw={700} size="sm">
            Expense
          </Text>
          <Text size="xl" fw={700} lh={1.2}>
            {`₹${data.totals.expense.toFixed(2)}`}
          </Text>
        </Card>
        <Card withBorder>
          <Text fw={700} size="sm">
            Balance
          </Text>
          <Text
            size="xl"
            fw={700}
            lh={1.2}
            c={data.totals.balance > 0 ? "green.6" : data.totals.balance < 0 ? "red.6" : "dimmed"}
          >
            {`₹${data.totals.balance.toFixed(2)}`}
          </Text>
        </Card>
      </SimpleGrid>

      <SimpleGrid cols={{ base: 1, lg: 2 }} spacing="lg">
        <Stack gap="sm" style={{ minWidth: 0 }}>
          <Title order={4}>Monthly income vs expense</Title>
          <Box w="100%" miw={0} h={260} mih={260}>
            <BarChart
              h={260}
              data={merged}
              dataKey="month"
              series={[
                { name: "income", color: "teal.6", label: "Income" },
                { name: "expense", color: "red.6", label: "Expense" },
              ]}
              tickLine="y"
              gridAxis="y"
              withLegend
              barProps={{ radius: 4 }}
            />
          </Box>
        </Stack>

        <Stack gap="sm" style={{ minWidth: 0 }}>
          <Title order={4}>Expenses by category</Title>
          {expenseBreakdownPending && <Skeleton h={260} radius="md" />}
          {expenseBreakdownError && (
            <Text c="red" size="sm">
              {(expenseBreakdownError as Error).message}
            </Text>
          )}
          {!expenseBreakdownPending && !expenseBreakdownError && expenseByCategory.length === 0 && (
            <Text c="dimmed" size="sm">
              No expense transactions yet. Add expenses to see a breakdown by category.
            </Text>
          )}
          {!expenseBreakdownPending && !expenseBreakdownError && expenseByCategory.length > 0 && (
            <Box w="100%" miw={0} h={260} mih={260}>
              <Group justify="center" align="center" h="100%">
                <DonutChart
                  size={220}
                  thickness={28}
                  paddingAngle={2}
                  tooltipDataSource="segment"
                  data={expenseByCategory}
                  chartLabel="Expenses"
                  strokeColor={isDark ? theme.colors.dark[7] : theme.white}
                />
              </Group>
            </Box>
          )}
        </Stack>
      </SimpleGrid>
    </Card>
  );
}
