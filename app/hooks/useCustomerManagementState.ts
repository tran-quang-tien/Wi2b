import { useEffect, useMemo, useState } from "react";
import type { SubmitFunction } from "react-router";

import {
  PAGE_SIZE,
  type RegistrationFormValues,
  type RegistrationRecord,
  type RegistrationStatus,
  type SortBy,
  type SortDirection,
  type StatusFilter,
} from "~/types/registration.types";

function sortCustomers(
  customers: RegistrationRecord[],
  sortBy: SortBy,
  sortDirection: SortDirection,
) {
  const sorted = [...customers].sort((left, right) => {
    if (sortBy === "NAME") {
      return left.name.localeCompare(right.name);
    }

    return (
      new Date(left.createdAt).getTime() - new Date(right.createdAt).getTime()
    );
  });

  return sortDirection === "ASC" ? sorted : sorted.reverse();
}

function createBulkSelectionTarget(): RegistrationRecord {
  return {
    id: "bulk-selection",
    name: "Selected registrations",
    email: "",
    address: "",
    country: "",
    taxId: "",
    businessType: "",
    firstName: "",
    lastName: "",
    phoneNumber: "",
    message: "",
    createdAt: new Date().toISOString(),
    status: "PENDING",
  };
}

export function useCustomerManagementState(
  registrations: RegistrationRecord[],
  submit: SubmitFunction,
) {
  const [customers, setCustomers] =
    useState<RegistrationRecord[]>(registrations);
  const [modalMode, setModalMode] = useState<"add" | "edit" | null>(null);
  const [selectedCustomer, setSelectedCustomer] =
    useState<RegistrationRecord | null>(null);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [sortBy, setSortBy] = useState<SortBy>("CREATED");
  const [sortDirection, setSortDirection] = useState<SortDirection>("DESC");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [deleteTarget, setDeleteTarget] = useState<RegistrationRecord | null>(
    null,
  );
  const [page, setPage] = useState(1);
  const [isSortOpen, setIsSortOpen] = useState(false);

  useEffect(() => {
    setCustomers(registrations);
  }, [registrations]);

  useEffect(() => {
    setSelectedIds((current) =>
      current.filter((id) =>
        customers.some((registration) => registration.id === id),
      ),
    );
  }, [customers]);

  useEffect(() => {
    if (!selectedCustomer) {
      return;
    }

    const nextSelectedCustomer =
      customers.find((customer) => customer.id === selectedCustomer.id) ?? null;
    setSelectedCustomer(nextSelectedCustomer);
  }, [customers, selectedCustomer]);

  useEffect(() => {
    setPage(1);
  }, [statusFilter, searchQuery, sortBy, sortDirection]);

  const filteredCustomers = useMemo(() => {
    const normalizedQuery = searchQuery.trim().toLowerCase();

    return customers.filter((customer) => {
      const matchesStatus =
        statusFilter === "ALL" || customer.status === statusFilter;

      const matchesSearch =
        !normalizedQuery ||
        customer.name.toLowerCase().includes(normalizedQuery) ||
        customer.email.toLowerCase().includes(normalizedQuery);

      return matchesStatus && matchesSearch;
    });
  }, [customers, searchQuery, statusFilter]);

  const sortedCustomers = useMemo(
    () => sortCustomers(filteredCustomers, sortBy, sortDirection),
    [filteredCustomers, sortBy, sortDirection],
  );

  const pageCount = Math.max(1, Math.ceil(sortedCustomers.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);

  const paginatedCustomers = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE;
    return sortedCustomers.slice(start, start + PAGE_SIZE);
  }, [currentPage, sortedCustomers]);

  const handleToggleSelection = (id: string) => {
    setSelectedIds((current) =>
      current.includes(id)
        ? current.filter((currentId) => currentId !== id)
        : [...current, id],
    );
  };

  const handleToggleAllOnPage = () => {
    const visibleIds = paginatedCustomers.map((customer) => customer.id);
    const everyVisibleSelected = visibleIds.every((id) =>
      selectedIds.includes(id),
    );

    setSelectedIds((current) => {
      if (everyVisibleSelected) {
        return current.filter((id) => !visibleIds.includes(id));
      }

      return [...new Set([...current, ...visibleIds])];
    });
  };

  const openAddModal = () => {
    setSelectedCustomer(null);
    setModalMode("add");
  };

  const openEditModal = (customer: RegistrationRecord) => {
    setSelectedCustomer(customer);
    setModalMode("edit");
  };

  const closeModal = () => {
    setModalMode(null);
    setSelectedCustomer(null);
  };

  const openDeleteModal = (customer: RegistrationRecord) => {
    setDeleteTarget(customer);
  };

  const openBulkDeleteModal = () => {
    setDeleteTarget(createBulkSelectionTarget());
  };

  const closeDeleteModal = () => {
    setDeleteTarget(null);
  };

  const closeSearch = () => {
    setIsSearchOpen(false);
    setSearchQuery("");
  };

  const handleSortChange = (value: {
    sortBy: SortBy;
    sortDirection: SortDirection;
  }) => {
    setSortBy(value.sortBy);
    setSortDirection(value.sortDirection);
    setIsSortOpen(false);
  };

  const handleSubmitAdd = (values: RegistrationFormValues) => {
    submit(
      { intent: "create", ...values },
      { method: "POST" }
    );
    closeModal();
  };

  const handleSubmitEdit = (values: RegistrationFormValues) => {
    if (!selectedCustomer) {
      return;
    }
    submit(
      { intent: "edit", id: selectedCustomer.id, ...values },
      { method: "POST" }
    );
    closeModal();
  };

  const handleStatusChange = (id: string, status: RegistrationStatus) => {
    // Optimistic update: flip status in local state immediately
    setCustomers((current) =>
      current.map((c) => (c.id === id ? { ...c, status } : c)),
    );
    submit(
      { intent: "update-status", id, status },
      { method: "POST" },
    );
  };

  const handleBulkStatusUpdate = (status: RegistrationStatus) => {
    if (!selectedIds.length) {
      return;
    }
    // Optimistic update: flip all selected statuses immediately
    const idsToUpdate = new Set(selectedIds);
    setCustomers((current) =>
      current.map((c) => (idsToUpdate.has(c.id) ? { ...c, status } : c)),
    );
    const formData = new FormData();
    formData.append(
      "intent",
      status === "APPROVED" ? "bulk-approve" : "bulk-reject",
    );
    selectedIds.forEach((id) => formData.append("ids", id));
    submit(formData, { method: "POST" });
  };

  const handleDeleteFromApp = () => {
    if (!deleteTarget) {
      return;
    }

    if (deleteTarget.id === "bulk-selection") {
      // Optimistic update: remove all selected rows immediately
      const idsToRemove = new Set(selectedIds);
      setCustomers((current) =>
        current.filter((c) => !idsToRemove.has(c.id)),
      );
      const formData = new FormData();
      formData.append("intent", "bulk-delete-app");
      selectedIds.forEach((id) => formData.append("ids", id));
      submit(formData, { method: "POST" });
      return;
    }

    // Optimistic update: remove the single row immediately
    const deletedId = deleteTarget.id;
    setCustomers((current) => current.filter((c) => c.id !== deletedId));
    submit(
      { intent: "delete-app", id: deletedId },
      { method: "POST" },
    );
  };

  return {
    customers,
    currentPage,
    deleteSelectedCount:
      deleteTarget?.id === "bulk-selection" ? selectedIds.length : 0,
    deleteTarget,
    handleBulkStatusUpdate,
    handleDeleteFromApp,
    handleSortChange,
    handleStatusChange,
    handleSubmitAdd,
    handleSubmitEdit,
    handleToggleAllOnPage,
    handleToggleSelection,
    isSearchOpen,
    isSortOpen,
    modalMode,
    openAddModal,
    openBulkDeleteModal,
    openDeleteModal,
    openEditModal,
    pageCount,
    paginatedCustomers,
    searchQuery,
    selectedCount: selectedIds.length,
    selectedCustomer,
    selectedIds,
    setIsSearchOpen,
    setIsSortOpen,
    setPage,
    setSearchQuery,
    setStatusFilter,
    sortBy,
    sortDirection,
    statusFilter,
    closeDeleteModal,
    closeModal,
    closeSearch,
    clearSelection: () => setSelectedIds([]),
  };
}
