import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Alert,
  Avatar,
  Box,
  Button,
  Chip,
  CircularProgress,
  Divider,
  IconButton,
  InputAdornment,
  LinearProgress,
  Menu,
  MenuItem,
  Paper,
  Stack,
  Tab,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Tabs,
  TextField,
  Typography
} from "@mui/material";

import CloudUploadOutlinedIcon from "@mui/icons-material/CloudUploadOutlined";
import SearchIcon from "@mui/icons-material/Search";
import DescriptionOutlinedIcon from "@mui/icons-material/DescriptionOutlined";
import CheckCircleOutlineIcon from "@mui/icons-material/CheckCircleOutlineOutlined";
import ErrorOutlineIcon from "@mui/icons-material/ErrorOutlineOutlined";
import HourglassEmptyIcon from "@mui/icons-material/HourglassEmpty";
import MoreVertIcon from "@mui/icons-material/MoreVert";
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutlineOutlined";
import ReplayIcon from "@mui/icons-material/Replay";
import FolderOpenOutlinedIcon from "@mui/icons-material/FolderOpenOutlined";
import AddIcon from "@mui/icons-material/Add";
import RefreshIcon from "@mui/icons-material/Refresh";
import SearchOffIcon from "@mui/icons-material/SearchOff";

import Sidebar from "../pages/Sidebar";
import api from "../services/api";

interface DocumentItem {
  id: string;
  filename: string;
  status: string;
  fileSize: number;
  uploadedAt: string;
  indexingStatus: string;
}

const statusColor = (status: string) => {
  switch (status) {
    case "COMPLETED":
      return "success";
    case "FAILED":
      return "error";
    case "PROCESSING":
      return "info";
    default:
      return "warning";
  }
};

const formatSize = (bytes: number) => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};

const formatDate = (date: string) =>
  new Date(date).toLocaleDateString(undefined, {
    day: "2-digit",
    month: "short",
    year: "numeric"
  });

const getIndexingStatusChip = (status: string) => {
  switch (status) {
    case "PENDING":
      return (
        <Chip
          label="Indexing Pending"
          color="warning"
          size="small"
          variant="outlined"
          sx={{ fontSize: 11, fontWeight: 600 }}
        />
      );
    case "PROCESSING":
      return (
        <Chip
          label="Generating Embeddings"
          color="info"
          size="small"
          variant="outlined"
          sx={{ fontSize: 11, fontWeight: 600 }}
        />
      );
    case "COMPLETED":
      return (
        <Chip
          label="Indexed"
          color="success"
          size="small"
          variant="outlined"
          sx={{ fontSize: 11, fontWeight: 600 }}
        />
      );
    case "FAILED":
      return (
        <Chip
          label="Indexing Failed"
          color="error"
          size="small"
          variant="outlined"
          sx={{ fontSize: 11, fontWeight: 600 }}
        />
      );
    default:
      return (
        <Chip
          label="Unknown"
          size="small"
          variant="outlined"
          sx={{ fontSize: 11, fontWeight: 600 }}
        />
      );
  }
};

export default function Documents() {
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("ALL");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [menuAnchor, setMenuAnchor] = useState<null | HTMLElement>(null);
  const [selectedDocument, setSelectedDocument] =
    useState<DocumentItem | null>(null);

  const loadDocuments = async () => {
    try {
      const response = await api.get("/documents");
      setDocuments(response.data);
    } catch (err: any) {
      setError(
        err.response?.data?.detail ||
          err.response?.data?.message ||
          "Unable to load documents."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDocuments();

    const interval = window.setInterval(loadDocuments, 5000);
    return () => window.clearInterval(interval);
  }, []);

  const stats = useMemo(
    () => ({
      total: documents.length,
      completed: documents.filter((d) => d.status === "COMPLETED").length,
      processing: documents.filter(
        (d) => d.status === "PROCESSING" || d.status === "UPLOADED"
      ).length,
      uploaded: documents.filter((d) => d.status === "UPLOADED").length,
      activeProcessing: documents.filter((d) => d.status === "PROCESSING").length,
      failed: documents.filter((d) => d.status === "FAILED").length
    }),
    [documents]
  );

  const filteredDocuments = useMemo(() => {
    return documents.filter((doc) => {
      const matchesSearch = doc.filename
        .toLowerCase()
        .includes(search.toLowerCase());

      const matchesStatus = filter === "ALL" || doc.status === filter;

      return matchesSearch && matchesStatus;
    });
  }, [documents, search, filter]);

  const handleUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (file.size > 10 * 1024 * 1024) {
      setError("File size must not exceed 10 MB.");
      event.target.value = "";
      return;
    }

    const formData = new FormData();
    formData.append("file", file);

    try {
      setUploading(true);
      setError("");
      setSuccess("");

      await api.post("/documents/upload", formData);

      setSuccess("Document uploaded successfully.");
      await loadDocuments();
    } catch (err: any) {
      setError(
        err.response?.data?.detail ||
          err.response?.data?.message ||
          "Document upload failed."
      );
    } finally {
      setUploading(false);
      event.target.value = "";
    }
  };

  const handleDelete = async (doc: DocumentItem) => {
    if (!window.confirm(`Delete "${doc.filename}"?`)) return;

    try {
      setError("");
      await api.delete(`/documents/${doc.id}`);
      setSuccess("Document deleted successfully.");
      await loadDocuments();
    } catch (err: any) {
      setError(
        err.response?.data?.detail ||
          err.response?.data?.message ||
          "Unable to delete document."
      );
    }
    setMenuAnchor(null);
  };

  const handleReprocess = async (doc: DocumentItem) => {
    if (
      !window.confirm(
        `Reprocess "${doc.filename}" from the original file? Manual edits will be overwritten.`
      )
    )
      return;

    try {
      setError("");
      await api.post(`/documents/${doc.id}/reprocess`);
      setSuccess("Document reprocessing has been queued.");
      await loadDocuments();
    } catch (err: any) {
      setError(
        err.response?.data?.detail ||
          err.response?.data?.message ||
          "Unable to reprocess document."
      );
    }
    setMenuAnchor(null);
  };

  const openMenu = (
    event: React.MouseEvent<HTMLElement>,
    doc: DocumentItem
  ) => {
    setMenuAnchor(event.currentTarget);
    setSelectedDocument(doc);
  };

  const closeMenu = () => {
    setMenuAnchor(null);
    setSelectedDocument(null);
  };

  const statCards = [
    {
      label: "Total documents",
      value: stats.total,
      icon: <DescriptionOutlinedIcon fontSize="small" />,
      color: "#2563EB",
      background: "#EFF6FF"
    },
    {
      label: "Processed",
      value: stats.completed,
      icon: <CheckCircleOutlineIcon fontSize="small" />,
      color: "#059669",
      background: "#ECFDF5"
    },
    {
      label: "Processing",
      value: stats.processing,
      icon: <HourglassEmptyIcon fontSize="small" />,
      color: "#D97706",
      background: "#FFFBEB"
    },
    {
      label: "Failed",
      value: stats.failed,
      icon: <ErrorOutlineIcon fontSize="small" />,
      color: "#DC2626",
      background: "#FEF2F2"
    }
  ];

  const statusTabs = [
    { label: "All", value: "ALL", count: stats.total },
    { label: "Completed", value: "COMPLETED", count: stats.completed },
    { label: "Processing", value: "PROCESSING", count: stats.activeProcessing },
    { label: "Uploaded", value: "UPLOADED", count: stats.uploaded },
    { label: "Failed", value: "FAILED", count: stats.failed }
  ];

  const emptyStateConfig = useMemo(() => {
    if (search.trim()) {
      return {
        icon: <SearchOffIcon fontSize="medium" />,
        color: "#4B5563",
        bg: "#F3F4F6",
        title: "No matching documents",
        description: `No files matched "${search}". Try clearing your search or switching tabs.`
      };
    }

    switch (filter) {
      case "COMPLETED":
        return {
          icon: <CheckCircleOutlineIcon fontSize="medium" />,
          color: "#059669",
          bg: "#ECFDF5",
          title: "No completed documents yet",
          description:
            "Documents will appear here once text extraction and processing finish."
        };
      case "PROCESSING":
        return {
          icon: <HourglassEmptyIcon fontSize="medium" />,
          color: "#D97706",
          bg: "#FFFBEB",
          title: "No documents currently processing",
          description:
            "All queued documents have finished processing or are awaiting upload."
        };
      case "UPLOADED":
        return {
          icon: <CloudUploadOutlinedIcon fontSize="medium" />,
          color: "#2563EB",
          bg: "#EFF6FF",
          title: "No newly uploaded documents waiting",
          description:
            "Uploaded files move automatically into processing once picked up by the worker."
        };
      case "FAILED":
        return {
          icon: <ErrorOutlineIcon fontSize="medium" />,
          color: "#DC2626",
          bg: "#FEF2F2",
          title: "No failed documents",
          description:
            "Great news—none of your documents encountered processing errors."
        };
      default:
        return {
          icon: <FolderOpenOutlinedIcon fontSize="medium" />,
          color: "#2563EB",
          bg: "#EFF6FF",
          title: "No documents in your knowledge base",
          description:
            "Upload a PDF, DOCX, or TXT file to start building your AI knowledge base."
        };
    }
  }, [filter, search]);

  return (
    <Box
      sx={{
        minHeight: "100vh",
        display: "flex",
        bgcolor: "#F5F7FB"
      }}
    >
      {/* Reusable Sidebar Component */}
      <Sidebar />

      {/* Main workspace */}
      <Box sx={{ flex: 1, minWidth: 0, p: { xs: 2, md: 3 } }}>
        {/* Compact Header */}
        <Stack
          direction={{ xs: "column", sm: "row" }}
          justifyContent="space-between"
          alignItems={{ xs: "flex-start", sm: "center" }}
          spacing={2}
          sx={{ mb: 2.5 }}
        >
          <Box sx={{ minWidth: 0 }}>
            <Typography variant="h5" fontWeight={750} color="#111827">
              Knowledge Management
            </Typography>
            <Typography variant="body2" color="text.secondary" mt={0.25}>
              Manage, organize and maintain your organization's knowledge.
            </Typography>
          </Box>

          <input
            ref={fileInputRef}
            type="file"
            hidden
            accept=".pdf,.docx,.txt"
            onChange={handleUpload}
          />
        </Stack>

        {uploading && <LinearProgress sx={{ mb: 2, borderRadius: 1 }} />}

        {error && (
          <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError("")}>
            {error}
          </Alert>
        )}

        {success && (
          <Alert
            severity="success"
            sx={{ mb: 2 }}
            onClose={() => setSuccess("")}
          >
            {success}
          </Alert>
        )}

        {/* Properly Spread Stat Cards */}
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: {
              xs: "1fr",
              sm: "repeat(2, minmax(0, 1fr))",
              lg: "repeat(4, minmax(0, 1fr))"
            },
            gap: 2,
            mb: 2.5
          }}
        >
          {statCards.map((card) => (
            <Paper
              key={card.label}
              elevation={0}
              sx={{
                p: 2,
                border: "1px solid #E5E7EB",
                borderRadius: 2.5,
                bgcolor: "#ffffff",
                minWidth: 0
              }}
            >
              <Stack
                direction="row"
                justifyContent="space-between"
                alignItems="center"
                spacing={1.5}
              >
                <Box sx={{ minWidth: 0, flex: 1 }}>
                  <Typography
                    color="text.secondary"
                    variant="caption"
                    fontWeight={600}
                    noWrap
                    display="block"
                  >
                    {card.label}
                  </Typography>
                  <Typography
                    variant="h5"
                    fontWeight={700}
                    color="#111827"
                    mt={0.5}
                  >
                    {card.value}
                  </Typography>
                </Box>

                <Avatar
                  variant="rounded"
                  sx={{
                    bgcolor: card.background,
                    color: card.color,
                    width: 40,
                    height: 40,
                    borderRadius: 2,
                    flexShrink: 0
                  }}
                >
                  {card.icon}
                </Avatar>
              </Stack>
            </Paper>
          ))}
        </Box>

        {/* Document table with Status Tabs */}
        <Paper
          elevation={0}
          sx={{
            border: "1px solid #E5E7EB",
            borderRadius: 3,
            bgcolor: "#ffffff",
            overflow: "hidden"
          }}
        >
          {/* Top toolbar: Title + Search & Refresh */}
          <Box sx={{ px: 2.5, pt: 2, pb: 1.5 }}>
            <Stack
              direction={{ xs: "column", md: "row" }}
              justifyContent="space-between"
              alignItems={{ xs: "flex-start", md: "center" }}
              spacing={1.5}
            >
              <Box>
                <Typography
                  variant="subtitle1"
                  fontWeight={700}
                  color="#111827"
                >
                  Your documents
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  View and manage your uploaded knowledge sources.
                </Typography>
              </Box>

              <Stack
                direction="row"
                spacing={1}
                sx={{ width: { xs: "100%", md: "auto" } }}
              >
                <TextField
                  size="small"
                  placeholder="Search documents..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  sx={{
                    minWidth: { xs: "100%", sm: 260 },
                    "& .MuiInputBase-root": { fontSize: 13, height: 34 }
                  }}
                  InputProps={{
                    startAdornment: (
                      <InputAdornment position="start">
                        <SearchIcon fontSize="small" color="action" />
                      </InputAdornment>
                    )
                  }}
                />

                <Button
                  variant="outlined"
                  size="small"
                  startIcon={<RefreshIcon fontSize="small" />}
                  onClick={loadDocuments}
                  sx={{
                    textTransform: "none",
                    fontSize: 13,
                    height: 34,
                    px: 1.5,
                    flexShrink: 0,
                    borderColor: "#E5E7EB",
                    color: "#374151",
                    "&:hover": { borderColor: "#D1D5DB", bgcolor: "#F9FAFB" }
                  }}
                >
                  Refresh
                </Button>

                <Button
                  variant="contained"
                  size="small"
                  startIcon={<AddIcon fontSize="small" />}
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploading}
                  sx={{
                    textTransform: "none",
                    fontSize: 13,
                    fontWeight: 600,
                    height: 34,
                    px: 1.5,
                    flexShrink: 0,
                    bgcolor: "#2563EB",
                    color: "#ffffff",
                    boxShadow: "none",
                    "&:hover": { bgcolor: "#1D4ED8", boxShadow: "none" }
                  }}
                >
                  {uploading ? "Uploading..." : "Upload document"}
                </Button>


              </Stack>
            </Stack>
          </Box>

          {/* Status Filter Tabs */}
          <Box sx={{ px: 2.5, borderBottom: "1px solid #E5E7EB" }}>
            <Tabs
              value={filter}
              onChange={(_, newValue) => setFilter(newValue)}
              variant="scrollable"
              scrollButtons="auto"
              sx={{
                minHeight: 40,
                "& .MuiTabs-indicator": {
                  bgcolor: "#2563EB",
                  height: 2
                },
                "& .MuiTab-root": {
                  minHeight: 40,
                  py: 0.75,
                  px: 1.75,
                  textTransform: "none",
                  fontSize: 13,
                  fontWeight: 600,
                  color: "#6B7280",
                  "&.Mui-selected": {
                    color: "#2563EB"
                  }
                }
              }}
            >
              {statusTabs.map((tab) => (
                <Tab
                  key={tab.value}
                  value={tab.value}
                  label={
                    <Stack direction="row" spacing={0.75} alignItems="center">
                      <span>{tab.label}</span>
                      <Box
                        component="span"
                        sx={{
                          px: 0.85,
                          py: 0.1,
                          borderRadius: 10,
                          fontSize: 11,
                          fontWeight: 700,
                          bgcolor:
                            filter === tab.value ? "#DBEAFE" : "#F3F4F6",
                          color: filter === tab.value ? "#1D4ED8" : "#4B5563"
                        }}
                      >
                        {tab.count}
                      </Box>
                    </Stack>
                  }
                />
              ))}
            </Tabs>
          </Box>

          {loading ? (
            <Box display="flex" justifyContent="center" py={7}>
              <CircularProgress size={28} />
            </Box>
          ) : filteredDocuments.length === 0 ? (
            <Box
              sx={{
                minHeight: 260,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                textAlign: "center",
                py: 6,
                px: 3
              }}
            >
              <Avatar
                sx={{
                  width: 52,
                  height: 52,
                  bgcolor: emptyStateConfig.bg,
                  color: emptyStateConfig.color,
                  mb: 1.75
                }}
              >
                {emptyStateConfig.icon}
              </Avatar>

              <Typography variant="subtitle1" fontWeight={700} color="#111827">
                {emptyStateConfig.title}
              </Typography>

              <Typography
                variant="body2"
                color="text.secondary"
                sx={{ maxWidth: 420, mt: 0.5 }}
              >
                {emptyStateConfig.description}
              </Typography>

              <Stack direction="row" spacing={1.25} sx={{ mt: 2.5 }}>
                {search.trim() && (
                  <Button
                    variant="outlined"
                    size="small"
                    onClick={() => setSearch("")}
                    sx={{ textTransform: "none", borderRadius: 2 }}
                  >
                    Clear search
                  </Button>
                )}

                {filter !== "ALL" && !search.trim() && (
                  <Button
                    variant="outlined"
                    size="small"
                    onClick={() => setFilter("ALL")}
                    sx={{ textTransform: "none", borderRadius: 2 }}
                  >
                    View all documents
                  </Button>
                )}

                {filter === "ALL" && !search.trim() && (
                  <Button
                    variant="contained"
                    size="small"
                    startIcon={<CloudUploadOutlinedIcon fontSize="small" />}
                    onClick={() => fileInputRef.current?.click()}
                    sx={{
                      bgcolor: "#2563EB",
                      textTransform: "none",
                      borderRadius: 2,
                      boxShadow: "none",
                      "&:hover": { bgcolor: "#1D4ED8", boxShadow: "none" }
                    }}
                  >
                    Upload your first document
                  </Button>
                )}
              </Stack>
            </Box>
          ) : (
            <TableContainer sx={{ overflowX: "auto" }}>
              <Table size="small" sx={{ minWidth: 720 }}>
                <TableHead>
                  <TableRow sx={{ bgcolor: "#F9FAFB" }}>
                    <TableCell sx={{ fontWeight: 700, py: 1.25 }}>
                      Document
                    </TableCell>
                    <TableCell sx={{ fontWeight: 700, py: 1.25 }}>
                      Status
                    </TableCell>
                    <TableCell sx={{ fontWeight: 700, py: 1.25 }}>
                      Size
                    </TableCell>
                    <TableCell sx={{ fontWeight: 700, py: 1.25 }}>
                      Uploaded
                    </TableCell>
                    <TableCell align="right" sx={{ fontWeight: 700, py: 1.25 }}>
                      Actions
                    </TableCell>
                  </TableRow>
                </TableHead>

                <TableBody>
                  {filteredDocuments.map((doc) => (
                    <TableRow
                      key={doc.id}
                      hover
                      sx={{ "&:last-child td": { borderBottom: 0 } }}
                    >
                      <TableCell sx={{ py: 1.25 }}>
                        <Stack
                          direction="row"
                          spacing={1.25}
                          alignItems="center"
                        >
                          <Avatar
                            sx={{
                              width: 34,
                              height: 34,
                              bgcolor: "#EFF6FF",
                              color: "#2563EB",
                              borderRadius: 1.5,
                              flexShrink: 0
                            }}
                          >
                            <DescriptionOutlinedIcon fontSize="small" />
                          </Avatar>

                          <Box sx={{ minWidth: 0 }}>
                            <Typography
                              variant="body2"
                              fontWeight={600}
                              color="#111827"
                              noWrap
                              title={doc.filename}
                            >
                              {doc.filename}
                            </Typography>
                            <Typography
                              variant="caption"
                              color="text.secondary"
                            >
                              Document
                            </Typography>
                          </Box>
                        </Stack>
                      </TableCell>

                      <TableCell sx={{ py: 1.25 }}>
                        <Stack
                          direction="row"
                          spacing={0.75}
                          flexWrap="wrap"
                          useFlexGap
                        >
                          <Chip
                            label={doc.status}
                            size="small"
                            color={statusColor(doc.status) as any}
                            variant="outlined"
                            sx={{ fontSize: 11, fontWeight: 600 }}
                          />
                          {getIndexingStatusChip(doc.indexingStatus)}
                        </Stack>
                      </TableCell>

                      <TableCell sx={{ py: 1.25, fontSize: 13 }}>
                        {formatSize(doc.fileSize)}
                      </TableCell>
                      <TableCell sx={{ py: 1.25, fontSize: 13 }}>
                        {formatDate(doc.uploadedAt)}
                      </TableCell>

                      <TableCell align="right" sx={{ py: 1.25 }}>
                        <Stack
                          direction="row"
                          spacing={0.5}
                          justifyContent="flex-end"
                        >
                          <IconButton
                            size="small"
                            title="View document"
                            onClick={() => navigate(`/documents/${doc.id}`)}
                          >
                            <VisibilityOutlinedIcon fontSize="small" />
                          </IconButton>

                          <IconButton
                            size="small"
                            title="More actions"
                            onClick={(e) => openMenu(e, doc)}
                          >
                            <MoreVertIcon fontSize="small" />
                          </IconButton>
                        </Stack>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          )}

          <Divider />

          <Box px={2.5} py={1.5}>
            <Typography variant="caption" color="text.secondary">
              Showing {filteredDocuments.length} of {documents.length} documents
            </Typography>
          </Box>
        </Paper>
      </Box>

      {/* Document action menu */}
      <Menu
        anchorEl={menuAnchor}
        open={Boolean(menuAnchor)}
        onClose={closeMenu}
      >
        <MenuItem
          onClick={() => {
            if (selectedDocument) {
              navigate(`/documents/${selectedDocument.id}`);
            }
            closeMenu();
          }}
        >
          <VisibilityOutlinedIcon fontSize="small" sx={{ mr: 1 }} />
          View / Edit
        </MenuItem>

        <MenuItem
          disabled={
            !selectedDocument ||
            selectedDocument.status === "PROCESSING" ||
            selectedDocument.status === "UPLOADED"
          }
          onClick={() => {
            if (selectedDocument) handleReprocess(selectedDocument);
            closeMenu();
          }}
        >
          <ReplayIcon fontSize="small" sx={{ mr: 1 }} />
          Reprocess
        </MenuItem>

        <MenuItem
          disabled={
            !selectedDocument || selectedDocument.status === "PROCESSING"
          }
          onClick={() => {
            if (selectedDocument) handleDelete(selectedDocument);
            closeMenu();
          }}
          sx={{ color: "error.main" }}
        >
          <DeleteOutlineIcon fontSize="small" sx={{ mr: 1 }} />
          Delete
        </MenuItem>
      </Menu>
    </Box>
  );
}
