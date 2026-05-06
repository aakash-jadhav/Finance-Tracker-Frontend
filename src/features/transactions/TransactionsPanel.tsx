/**
 * Transactions UI: add form, server-driven data table (filters, pagination, global search), edit modal.
 */
import {
  ActionIcon,
  Autocomplete,
  Badge,
  Button,
  Card,
  Group,
  Modal,
  NumberInput,
  Select,
  SimpleGrid,
  Stack,
  Text,
  TextInput,
  useMantineColorScheme,
  useMantineTheme
} from "@mantine/core";
import { DatePickerInput, DateTimePicker } from "@mantine/dates";
import { useForm } from "@mantine/form";
import { useDebouncedValue, useMediaQuery } from "@mantine/hooks";
import { notifications } from "@mantine/notifications";
import { IconEdit, IconTrash } from "@tabler/icons-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  MantineReactTable,
  useMantineReactTable,
  type MRT_ColumnDef,
  type MRT_ColumnFiltersState,
  type MRT_PaginationState
} from "mantine-react-table-open";
import dayjs from "dayjs";
import { useEffect, useMemo, useState } from "react";
import {
  createTransaction,
  deleteTransaction,
  listTransactions,
  updateTransaction,
  type ListTransactionsResult
} from "./transactionsApi";
import type { Transaction, TransactionType } from "./types";

const CATEGORY_SUGGESTIONS = [
  "Food",
  "Rent",
  "Salary",
  "Transport",
  "Utilities",
  "Entertainment",
  "Healthcare",
  "Education",
  "Shopping",
  "Other"
];

const TYPE_FILTER_OPTIONS = [
  { value: "income", label: "Income" },
  { value: "expense", label: "Expense" }
] as const;

/** Coerces MRT filter values to string for safe `.trim()` and API params. */
function normalizeText(value: unknown): string {
  return typeof value === "string" ? value : "";
}

/** Stable key for React Query / effects when debounced column filters change. */
function filtersKey(filters: MRT_ColumnFiltersState) {
  return JSON.stringify(filters.map((f) => ({ id: f.id, value: f.value })));
}

/**
 * Smooth pagination within the same session only. Avoids showing another user's rows as placeholder
 * after login (unlike `keepPreviousData`, which can bridge distinct `sessionKey` values).
 */
function keepPreviousPageDataForSession(sessionKey: string) {
  return (
    previousData: ListTransactionsResult | undefined,
    previousQuery: { queryKey: readonly unknown[] } | undefined
  ): ListTransactionsResult | undefined => {
    const key = previousQuery?.queryKey;
    if (!previousData || !key || key[2] !== sessionKey) return undefined;
    return previousData;
  };
}

/** Main transactions feature: Mantine React Table wired to `listTransactions` and CRUD mutations. */
export default function TransactionsPanel({ sessionKey }: { sessionKey: string }) {
  const theme = useMantineTheme();
  const { colorScheme } = useMantineColorScheme();
  const isDark = colorScheme === "dark";
  const isMobile = useMediaQuery("(max-width: 48em)");
  const [startDate, setStartDate] = useState<string | null>(null);
  const [endDate, setEndDate] = useState<string | null>(null);
  const [columnFilters, setColumnFilters] = useState<MRT_ColumnFiltersState>([]);
  const [globalFilter, setGlobalFilter] = useState("");
  const [pagination, setPagination] = useState<MRT_PaginationState>({ pageIndex: 0, pageSize: 20 });
  const [editing, setEditing] = useState<Transaction | null>(null);

  const [debouncedGlobal] = useDebouncedValue(normalizeText(globalFilter), 400);
  const [debouncedColumnFilters] = useDebouncedValue(columnFilters, 400);

  const queryClient = useQueryClient();
  const serializedStartDate =
    startDate && dayjs(startDate).isValid() ? dayjs(startDate).format("YYYY-MM-DD") : undefined;
  const serializedEndDate =
    endDate && dayjs(endDate).isValid() ? dayjs(endDate).format("YYYY-MM-DD") : undefined;

  const categoryFromTable = useMemo(() => {
    const raw = debouncedColumnFilters.find((f) => f.id === "category")?.value;
    const v = typeof raw === "string" ? raw.trim() : "";
    return v || undefined;
  }, [debouncedColumnFilters]);

  const typeFromTable = useMemo((): TransactionType | undefined => {
    const raw = debouncedColumnFilters.find((f) => f.id === "type")?.value;
    return raw === "income" || raw === "expense" ? raw : undefined;
  }, [debouncedColumnFilters]);
  const categoryFilterValue = useMemo(() => {
    const raw = columnFilters.find((f) => f.id === "category")?.value;
    return typeof raw === "string" ? raw : "";
  }, [columnFilters]);
  const typeFilterValue = useMemo(() => {
    const raw = columnFilters.find((f) => f.id === "type")?.value;
    return raw === "income" || raw === "expense" ? raw : null;
  }, [columnFilters]);

  const debouncedFiltersKey = useMemo(() => filtersKey(debouncedColumnFilters), [debouncedColumnFilters]);

  /** Updates a single column filter while clearing stale entries for that column id. */
  const setColumnFilterValue = (id: "category" | "type", value: string | null) => {
    setColumnFilters((prev) => {
      const remaining = prev.filter((f) => f.id !== id);
      if (!value) return remaining;
      return [...remaining, { id, value }];
    });
  };

  useEffect(() => {
    setPagination((p) => ({ ...p, pageIndex: 0 }));
  }, [debouncedGlobal, serializedStartDate, serializedEndDate, debouncedFiltersKey]);

  const { data, isLoading, isFetching, error } = useQuery({
    queryKey: [
      "transactions",
      "list",
      sessionKey,
      pagination.pageIndex,
      pagination.pageSize,
      serializedStartDate,
      serializedEndDate,
      categoryFromTable,
      typeFromTable,
      debouncedGlobal
    ],
    queryFn: () =>
      listTransactions({
        startDate: serializedStartDate,
        endDate: serializedEndDate,
        category: categoryFromTable,
        type: typeFromTable,
        search: normalizeText(debouncedGlobal).trim() || undefined,
        page: pagination.pageIndex + 1,
        limit: pagination.pageSize
      }),
    placeholderData: keepPreviousPageDataForSession(sessionKey)
  });

  const rows = data?.items ?? [];
  const rowCount = data?.pagination.total ?? 0;

  const createMutation = useMutation({
    mutationFn: createTransaction,
    onMutate: () => {
      const notificationId = "transaction-create";
      notifications.show({
        id: notificationId,
        loading: true,
        title: "Creating transaction",
        message: "Saving your transaction...",
        autoClose: false,
        withCloseButton: false
      });
      return { notificationId };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["transactions"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
    onError: (error, _variables, context) => {
      notifications.update({
        id: context?.notificationId ?? "transaction-create",
        loading: false,
        color: "red",
        title: "Failed to create transaction",
        message: error instanceof Error ? error.message : "Something went wrong.",
        autoClose: 4000,
        withCloseButton: true
      });
    },
    onSettled: (_data, error, _variables, context) => {
      if (error) return;
      notifications.update({
        id: context?.notificationId ?? "transaction-create",
        loading: false,
        color: "green",
        title: "Transaction created",
        message: "Your transaction was added successfully.",
        autoClose: 2500,
        withCloseButton: true
      });
    }
  });

  const deleteMutation = useMutation({
    mutationFn: deleteTransaction,
    onMutate: (id) => {
      const notificationId = `transaction-delete-${id}`;
      notifications.show({
        id: notificationId,
        loading: true,
        title: "Deleting transaction",
        message: "Removing transaction...",
        autoClose: false,
        withCloseButton: false
      });
      return { notificationId };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["transactions"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
    onError: (error, variable, context) => {
      notifications.update({
        id: context?.notificationId ?? `transaction-delete-${variable}`,
        loading: false,
        color: "red",
        title: "Failed to delete transaction",
        message: error instanceof Error ? error.message : "Something went wrong.",
        autoClose: 4000,
        withCloseButton: true
      });
    },
    onSettled: (_data, error, variable, context) => {
      if (error) return;
      notifications.update({
        id: context?.notificationId ?? `transaction-delete-${variable}`,
        loading: false,
        color: "green",
        title: "Transaction deleted",
        message: "Transaction removed successfully.",
        autoClose: 2500,
        withCloseButton: true
      });
    }
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Partial<Omit<Transaction, "_id">> }) =>
      updateTransaction(id, payload),
    onMutate: ({ id }) => {
      const notificationId = `transaction-update-${id}`;
      notifications.show({
        id: notificationId,
        loading: true,
        title: "Updating transaction",
        message: "Applying your changes...",
        autoClose: false,
        withCloseButton: false
      });
      return { notificationId };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["transactions"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      setEditing(null);
    },
    onError: (error, variables, context) => {
      notifications.update({
        id: context?.notificationId ?? `transaction-update-${variables.id}`,
        loading: false,
        color: "red",
        title: "Failed to update transaction",
        message: error instanceof Error ? error.message : "Something went wrong.",
        autoClose: 4000,
        withCloseButton: true
      });
    },
    onSettled: (_data, error, variables, context) => {
      if (error) return;
      notifications.update({
        id: context?.notificationId ?? `transaction-update-${variables.id}`,
        loading: false,
        color: "green",
        title: "Transaction updated",
        message: "Transaction changes saved.",
        autoClose: 2500,
        withCloseButton: true
      });
    }
  });

  const createForm = useForm({
    initialValues: {
      category: "",
      amount: "0",
      type: "expense" as TransactionType,
      description: "",
      /** `YYYY-MM-DD` string so Mantine `DatePickerInput` stays controlled and shows today by default. */
      date: dayjs().format("YYYY-MM-DD")
    },
    validate: {
      category: (value) => (value.trim().length === 0 ? "Category is required." : null),
      amount: (value) => {
        const parsed = Number(value);
        if (!Number.isFinite(parsed)) return "Amount must be a valid number.";
        if (parsed <= 0) return "Amount must be greater than 0.";
        return null;
      },
      type: (value) => (value === "income" || value === "expense" ? null : "Type is required."),
      date: (value) => {
        if (value == null || value === "") return "Date is required.";
        if (typeof value === "string" && value.trim() === "") return "Date is required.";
        return dayjs(value).isValid() ? null : "Date is required.";
      }
    }
  });

  const createDateInputProps = createForm.getInputProps("date");

  const editForm = useForm({
    initialValues: {
      amount: 0,
      category: "",
      type: "expense" as TransactionType,
      description: "",
      date: new Date()
    }
  });

  useEffect(() => {
    if (!editing) return;
    editForm.setValues({
      amount: editing.amount,
      category: editing.category,
      type: editing.type,
      description: editing.description ?? "",
      date: new Date(editing.date)
    });
  }, [editing]);

  const editDateInputProps = editForm.getInputProps("date");

  const columns = useMemo<MRT_ColumnDef<Transaction>[]>(
    () => [
      {
        accessorKey: "date",
        header: "Date",
        enableColumnFilter: false,
        Cell: ({ cell }) => dayjs(cell.getValue<string>()).format("D MMM YYYY")
      },
      {
        accessorKey: "category",
        header: "Category"
      },
      {
        accessorKey: "type",
        header: "Type",
        filterVariant: "select",
        mantineFilterSelectProps: {
          data: [...TYPE_FILTER_OPTIONS]
        },
        Cell: ({ cell }) => {
          const t = cell.getValue<TransactionType>();
          const isIncome = t === "income";
          const badgeColor = isIncome ? "teal" : "red";
          const badgeStyles = isDark
            ? {
                root: {
                  backgroundColor: isIncome ? theme.colors.teal[9] : theme.colors.red[9],
                  color: isIncome ? theme.colors.teal[1] : theme.colors.red[1],
                  borderColor: isIncome ? theme.colors.teal[7] : theme.colors.red[7]
                }
              }
            : undefined;
          return (
            <Badge
              size="sm"
              variant={isDark ? "outline" : "light"}
              color={badgeColor}
              styles={badgeStyles}
            >
              {t}
            </Badge>
          );
        }
      },
      {
        accessorKey: "amount",
        header: "Amount",
        enableColumnFilter: false,
        Cell: ({ cell }) => `₹${Number(cell.getValue()).toFixed(2)}`
      },
      {
        accessorKey: "description",
        header: "Description",
        enableColumnFilter: false,
        Cell: ({ cell }) => cell.getValue<string>() || "—"
      }
    ],
    [isDark, theme.colors.red, theme.colors.teal]
  );

  const table = useMantineReactTable({
    columns,
    data: rows,
    enableRowActions: true,
    positionActionsColumn: "last",
    renderRowActions: ({ row }) => (
      <Group gap={4} wrap="nowrap">
        <ActionIcon
          variant="subtle"
          color="gray"
          aria-label="Edit transaction"
          onClick={() => setEditing(row.original)}
        >
          <IconEdit size={18} />
        </ActionIcon>
        <ActionIcon
          variant="subtle"
          color="red"
          aria-label="Delete transaction"
          loading={deleteMutation.isPending && deleteMutation.variables === row.original._id}
          onClick={() => deleteMutation.mutate(row.original._id)}
        >
          <IconTrash size={18} />
        </ActionIcon>
      </Group>
    ),
    manualPagination: true,
    manualFiltering: true,
    rowCount,
    onPaginationChange: setPagination,
    onColumnFiltersChange: setColumnFilters,
    onGlobalFilterChange: (updater) => {
      setGlobalFilter((prev) => {
        const next =
          typeof updater === "function"
            ? updater(prev)
            : updater;
        return normalizeText(next);
      });
    },
    initialState: { density: "xs" },
    state: {
      pagination,
      columnFilters,
      globalFilter,
      isLoading: isLoading && !data,
      showProgressBars: isFetching
    },
    enableStickyHeader: true,
    mantineTableProps: { striped: true, highlightOnHover: true },
    mantinePaperProps: { shadow: "none", withBorder: true },
    enableGlobalFilter: true,
    enableGlobalFilterModes: false,
    enableGlobalFilterRankedResults: false,
    enableFilterMatchHighlighting: false,
    renderEmptyRowsFallback: () => <Text size="sm">No transactions yet.</Text>,
    getRowId: (row) => row._id,
    paginationDisplayMode: isMobile ? "pages" : "default",
    mantinePaginationProps: {
      boundaries: 1,
      siblings: isMobile ? 0 : 1,
      size: isMobile ? "sm" : "md",
      withEdges: !isMobile
    },
    mantineTopToolbarProps: {
      px: "xs",
      py: "sm",
      style: { alignItems: isMobile ? "stretch" : undefined }
    },
    mantineBottomToolbarProps: {
      px: "xs",
      py: "xs",
      style: { alignItems: isMobile ? "stretch" : undefined }
    },
    renderTopToolbarCustomActions: () => (
      <Stack gap="xs" w="100%">
        <Group justify="space-between" gap="xs" wrap="wrap">
          <Text fw={600} size="sm" c="dimmed">
            Filter
          </Text>
          <Button
            variant="subtle"
            size={isMobile ? "sm" : "xs"}
            onClick={() => {
              setStartDate(null);
              setEndDate(null);
              setColumnFilterValue("category", null);
              setColumnFilterValue("type", null);
            }}
          >
            Clear
          </Button>
        </Group>

        <SimpleGrid cols={{ base: 1, xs: 2, md: 4 }} spacing="xs" verticalSpacing="xs">
          <DatePickerInput
            placeholder="Start date"
            value={startDate}
            onChange={setStartDate}
            valueFormat="YYYY-MM-DD"
            clearable
            size={isMobile ? "sm" : "xs"}
          />
          <DatePickerInput
            placeholder="End date"
            value={endDate}
            onChange={setEndDate}
            valueFormat="YYYY-MM-DD"
            clearable
            size={isMobile ? "sm" : "xs"}
          />
          <Autocomplete
            placeholder="Category"
            data={CATEGORY_SUGGESTIONS}
            value={categoryFilterValue}
            onChange={(value) => setColumnFilterValue("category", value)}
            size={isMobile ? "sm" : "xs"}
          />
          <Select
            placeholder="Type"
            data={[...TYPE_FILTER_OPTIONS]}
            value={typeFilterValue}
            onChange={(value) => setColumnFilterValue("type", value)}
            clearable
            size={isMobile ? "sm" : "xs"}
          />
        </SimpleGrid>
      </Stack>
    )
  });

  return (
    <Stack gap="md">
      <Card withBorder>
        <form
          onSubmit={createForm.onSubmit((values) => {
            const parsedDate = dayjs(values.date);
            if (!parsedDate.isValid()) {
              createForm.setFieldError("date", "Date is required.");
              return;
            }
            createMutation.mutate(
              {
                amount: Number(values.amount),
                category: values.category.trim(),
                type: values.type,
                description: normalizeText(values.description).trim(),
                date: parsedDate.startOf("day").toDate().toISOString()
              },
              {
                onSuccess: () => {
                  createForm.reset();
                  createForm.setFieldValue("type", "expense");
                  createForm.setFieldValue("amount", "0");
                  createForm.setFieldValue("date", dayjs().format("YYYY-MM-DD"));
                }
              }
            );
          })}
        >
          <SimpleGrid cols={{ base: 1, sm: 2, md: 3 }}>
            <Autocomplete
              label="Category"
              placeholder="Type or select category"
              data={CATEGORY_SUGGESTIONS}
              {...createForm.getInputProps("category")}
            />
            <TextInput label="Amount" {...createForm.getInputProps("amount")} />
            <Select
              label="Type"
              data={[{ value: "income", label: "Income" }, { value: "expense", label: "Expense" }]}
              {...createForm.getInputProps("type")}
            />
            <TextInput label="Description" {...createForm.getInputProps("description")} />
            <DatePickerInput
              label="Date"
              valueFormat="YYYY-MM-DD"
              clearable={false}
              {...createDateInputProps}
              onChange={(value) => {
                createForm.clearFieldError("date");
                if (value != null && dayjs(value).isValid()) {
                  createDateInputProps.onChange(dayjs(value).format("YYYY-MM-DD"));
                } else {
                  createDateInputProps.onChange(value);
                }
              }}
            />
            <Button mt="auto" type="submit" loading={createMutation.isPending}>
              Add Transaction
            </Button>
          </SimpleGrid>
        </form>
      </Card>

      {error && <Text c="red">{(error as Error).message}</Text>}

      <Card withBorder p={0}>
        <MantineReactTable table={table} />
      </Card>

      <Modal opened={!!editing} onClose={() => setEditing(null)} title="Edit transaction" size="md">
        <form
          onSubmit={editForm.onSubmit((values) => {
            if (!editing) return;
            const parsed = dayjs(values.date);
            if (!parsed.isValid()) {
              editForm.setFieldError("date", "Invalid date.");
              return;
            }
            updateMutation.mutate({
              id: editing._id,
              payload: {
                amount: values.amount,
                category: values.category,
                type: values.type,
                description: normalizeText(values.description).trim() || undefined,
                date: parsed.toISOString()
              }
            });
          })}
        >
          <Stack gap="sm">
            <NumberInput label="Amount" min={0.01} step={0.01} decimalScale={2} {...editForm.getInputProps("amount")} />
            <TextInput label="Category" {...editForm.getInputProps("category")} />
            <Select
              label="Type"
              data={[
                { value: "income", label: "Income" },
                { value: "expense", label: "Expense" }
              ]}
              {...editForm.getInputProps("type")}
            />
            <TextInput label="Description" {...editForm.getInputProps("description")} />
            <DateTimePicker
              label="Date"
              valueFormat="YYYY-MM-DD HH:mm"
              {...editDateInputProps}
              onChange={(value) => {
                editForm.clearFieldError("date");
                editDateInputProps.onChange(value);
              }}
            />
            <Group justify="flex-end" mt="md">
              <Button variant="default" onClick={() => setEditing(null)} type="button">
                Cancel
              </Button>
              <Button type="submit" loading={updateMutation.isPending}>
                Save
              </Button>
            </Group>
          </Stack>
        </form>
      </Modal>
    </Stack>
  );
}
