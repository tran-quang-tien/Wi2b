import { useEffect, useMemo, useState } from "react";

import {
  canTransitionRegistrationStatus,
  PAGE_SIZE,
  type RegistrationRecord,
  type RegistrationStatus,
  type SortBy,
  type SortDirection,
  type StatusFilter,
} from "./types";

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
    company: "",
    companyName: "",
    email: "",
    phone: "",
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
) {
  const [customers, setCustomers] = useState<RegistrationRecord[]>(registrations);
  const [modalMode, setModalMode] = useState<"add" | "edit" | null>(null);
  const [selectedCustomer, setSelectedCustomer] = useState<RegistrationRecord | null>(
    null,
  );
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
        (customer.company ?? "").toLowerCase().includes(normalizedQuery) ||
        customer.companyName.toLowerCase().includes(normalizedQuery) ||
        customer.email.toLowerCase().includes(normalizedQuery) ||
        (customer.phone ?? "").toLowerCase().includes(normalizedQuery) ||
        customer.phoneNumber.toLowerCase().includes(normalizedQuery);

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

  const selectedCustomers = useMemo(
    () => customers.filter((customer) => selectedIds.includes(customer.id)),
    [customers, selectedIds],
  );

  const canBulkApprove =
    selectedCustomers.length > 0 &&
    selectedCustomers.every((customer) =>
      canTransitionRegistrationStatus(customer.status, "APPROVED"),
    );

  const canBulkReject =
    selectedCustomers.length > 0 &&
    selectedCustomers.every((customer) =>
      canTransitionRegistrationStatus(customer.status, "REJECTED"),
    );

  const handleToggleSelection = (id: string) => {
    setSelectedIds((current) =>
      current.includes(id)
        ? current.filter((currentId) => currentId !== id)
        : [...current, id],
    );
  };

  const handleToggleAllOnPage = () => {
    const visibleIds = paginatedCustomers.map((customer) => customer.id);
    const everyVisibleSelected = visibleIds.every((id) => selectedIds.includes(id));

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

  const replaceCustomer = (nextCustomer: RegistrationRecord) => {
    setCustomers((current) =>
      current.map((customer) =>
        customer.id === nextCustomer.id ? nextCustomer : customer,
      ),
    );
  };

  const handleStatusChange = (id: string, status: RegistrationStatus) => {
    setCustomers((current) =>
      current.map((customer) =>
        customer.id === id ? { ...customer, status } : customer,
      ),
    );
  };

  const handleBulkStatusUpdate = (status: RegistrationStatus) => {
    if (!selectedIds.length) {
      return;
    }

    const selected = new Set(selectedIds);

    setCustomers((current) =>
      current.map((customer) =>
        selected.has(customer.id) ? { ...customer, status } : customer,
      ),
    );
    setSelectedIds([]);
  };

  const handleDeleteFromApp = () => {
    if (!deleteTarget) {
      return;
    }

    if (deleteTarget.id === "bulk-selection") {
      const selected = new Set(selectedIds);
      setCustomers((current) =>
        current.filter((customer) => !selected.has(customer.id)),
      );
      setSelectedIds([]);
      setDeleteTarget(null);
      return;
    }

    setCustomers((current) =>
      current.filter((customer) => customer.id !== deleteTarget.id),
    );
    setDeleteTarget(null);
  };

  return {
    customers,
    canBulkApprove,
    canBulkReject,
    currentPage,
    deleteSelectedCount:
      deleteTarget?.id === "bulk-selection" ? selectedIds.length : 0,
    deleteTarget,
    handleBulkStatusUpdate,
    handleDeleteFromApp,
    handleSortChange,
    handleStatusChange,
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
    replaceCustomer,
  };
}
