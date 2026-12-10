import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  Alert,
  Avatar,
  Box,
  Button,
  Chip,
  CircularProgress,
  Divider,
  Paper,
  Stack,
  TextField,
  Typography
} from "@mui/material";

import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import DescriptionOutlinedIcon from "@mui/icons-material/DescriptionOutlined";
import SaveOutlinedIcon from "@mui/icons-material/SaveOutlined";
import RefreshIcon from "@mui/icons-material/Refresh";
import InfoOutlinedIcon from "@mui/icons-material/InfoOutlined";

import Sidebar from "../pages/Sidebar";
import api from "../services/api";

interface DocumentDetail {
  id: string;
  filename: string;
  status: string;
  fileSize: number;
  uploadedAt: string;
  content: string | null;
}

export default function DocumentDetails() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [document, setDocument] = useState<DocumentDetail | null>(null);
  const [content, setContent] = useState("");
  const [originalContent, setOriginalContent] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadDocument = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get(`/documents/${id}`);

      setDocument(response.data);
      setContent(response.data.content ?? "");
      setOriginalContent(response.data.content ?? "");
    } catch (err: any) {
      setError(
        err.response?.data?.detail ||
          err.response?.data?.message ||
          "Unable to load document."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (id) loadDocument();
  }, [id]);

  const handleSave = async () => {
    if (!id || !content.trim()) {
      setError("Content cannot be empty.");
      return;
    }

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      const response = await api.put(`/documents/${id}/content`, {
        content
      });

      setDocument(response.data);
      setContent(response.data.content ?? "");
      setOriginalContent(response.data.content ?? "");
      setSuccess("Changes saved successfully.");
    } catch (err: any) {
      setError(
        err.response?.data?.detail ||
          err.response?.data?.message ||
          "Unable to save changes."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleReset = () => {
    setContent(originalContent);
    setError("");
    setSuccess("");
  };

  const isProcessing = document?.status === "PROCESSING";
  const hasChanges = content !== originalContent;

  const getStatusBadge = (status: string) => {
    if (status === "COMPLETED") {
      return {
        label: "Indexed & Ready",
        dotColor: "#10B981",
        bgcolor: "#ECFDF5",
        color: "#047857",
        borderColor: "#A7F3D0"
      };
    }
    if (status === "FAILED") {
      return {
        label: "Indexing Failed",
        dotColor: "#EF4444",
        bgcolor: "#FEF2F2",
        color: "#B91C1C",
        borderColor: "#FECACA"
      };
    }
    return {
      label: status || "Processing",
      dotColor: "#F59E0B",
      bgcolor: "#FFFBEB",
      color: "#B45309",
      borderColor: "#FDE68A"
    };
  };

  if (loading) {
    return (
      <Box sx={{ display: "flex", minHeight: "100vh", bgcolor: "#F5F7FB" }}>
        <Sidebar />
        <Box flexGrow={1} minHeight="70vh" display="flex" justifyContent="center" alignItems="center">
          <CircularProgress />
        </Box>
      </Box>
    );
  }

  if (!document) {
    return (
      <Box sx={{ display: "flex", minHeight: "100vh", bgcolor: "#F5F7FB" }}>
        <Sidebar />
        <Box flexGrow={1} p={4}>
          <Alert severity="error">
            {error || "Document not found."}
          </Alert>
          <Button onClick={() => navigate("/documents")} sx={{ mt: 2 }}>
            Back to Knowledge Management
          </Button>
        </Box>
      </Box>
    );
  }

  const statusStyle = getStatusBadge(document.status);

  return (
    <Box sx={{ display: "flex", minHeight: "100vh", bgcolor: "#F5F7FB" }}>
      <Sidebar />

      <Box sx={{ flexGrow: 1, minWidth: 0, p: { xs: 2, md: 3 } }}>
        <Box sx={{ maxWidth: 1400, mx: "auto" }}>
          {/* Refined Styled Top Header Card */}
          <Paper
            elevation={0}
            sx={{
              p: { xs: 2, md: 2.5 },
              mb: 2.5,
              borderRadius: 3,
              border: "1px solid #E2E8F0",
              background: "linear-gradient(135deg, #FFFFFF 0%, #F8FAFC 100%)",
              boxShadow: "0 1px 3px rgba(15, 23, 42, 0.04)"
            }}
          >
            {/* Top Navigation & Status Row */}
            <Stack
              direction="row"
              justifyContent="space-between"
              alignItems="center"
              spacing={2}
              mb={2}
            >
              <Button
                startIcon={<ArrowBackIcon sx={{ fontSize: 16 }} />}
                onClick={() => navigate("/documents")}
                size="small"
                sx={{
                  textTransform: "none",
                  fontWeight: 600,
                  color: "#475569",
                  bgcolor: "#F1F5F9",
                  px: 1.5,
                  py: 0.5,
                  borderRadius: 2,
                  "&:hover": {
                    bgcolor: "#E2E8F0",
                    color: "#0F172A"
                  }
                }}
              >
                Back to Knowledge Management
              </Button>

              <Stack direction="row" spacing={1} alignItems="center">
                {hasChanges && (
                  <Chip
                    size="small"
                    label="Unsaved edits"
                    sx={{
                      fontWeight: 600,
                      fontSize: "0.75rem",
                      bgcolor: "#FEF3C7",
                      color: "#92400E",
                      border: "1px solid #FDE68A"
                    }}
                  />
                )}

                <Chip
                  size="small"
                  icon={
                    <Box
                      component="span"
                      sx={{
                        width: 8,
                        height: 8,
                        borderRadius: "50%",
                        bgcolor: statusStyle.dotColor,
                        ml: 1,
                        display: "inline-block"
                      }}
                    />
                  }
                  label={statusStyle.label}
                  sx={{
                    fontWeight: 600,
                    fontSize: "0.75rem",
                    bgcolor: statusStyle.bgcolor,
                    color: statusStyle.color,
                    border: `1px solid ${statusStyle.borderColor}`
                  }}
                />
              </Stack>
            </Stack>

            <Divider sx={{ mb: 2, borderColor: "#F1F5F9" }} />

            {/* Title, File Subtitle & Quick Save Actions */}
            <Stack
              direction={{ xs: "column", md: "row" }}
              justifyContent="space-between"
              alignItems={{ xs: "flex-start", md: "center" }}
              spacing={2}
            >
              <Stack direction="row" spacing={2} alignItems="center" sx={{ minWidth: 0 }}>
                <Avatar
                  sx={{
                    width: 48,
                    height: 48,
                    background: "linear-gradient(135deg, #2563EB 0%, #1D4ED8 100%)",
                    color: "#FFFFFF",
                    borderRadius: 2.5,
                    boxShadow: "0 4px 10px rgba(37, 99, 235, 0.22)"
                  }}
                >
                  <DescriptionOutlinedIcon />
                </Avatar>

                <Box sx={{ minWidth: 0 }}>
                  <Typography
                    variant="h6"
                    fontWeight={750}
                    color="#0F172A"
                    lineHeight={1.2}
                  >
                    Document Editor
                  </Typography>
                  <Typography
                    variant="body2"
                    color="#64748B"
                    noWrap
                    title={document.filename}
                    sx={{ mt: 0.25, fontWeight: 500 }}
                  >
                    {document.filename}
                  </Typography>
                </Box>
              </Stack>
            </Stack>
          </Paper>

          {error && (
            <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError("")}>
              {error}
            </Alert>
          )}

          {success && (
            <Alert severity="success" sx={{ mb: 2 }} onClose={() => setSuccess("")}>
              {success}
            </Alert>
          )}

          {isProcessing && (
            <Alert severity="info" sx={{ mb: 2 }}>
              This document is currently processing. Editing is temporarily disabled.
            </Alert>
          )}

          {/* Horizontal Compact Metadata & Tip Bar */}
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: { xs: "1fr", lg: "minmax(0, 1.4fr) minmax(0, 1fr)" },
              gap: 2,
              mb: 2.5,
              width: "100%"
            }}
          >
            {/* Compact Horizontal Document Info */}
            <Paper
              elevation={0}
              sx={{
                px: 2.5,
                py: 1.5,
                border: "1px solid #E5E7EB",
                borderRadius: 2.5,
                display: "flex",
                alignItems: "center",
                minWidth: 0,
                overflow: "hidden"
              }}
            >
              <Stack
                direction={{ xs: "column", sm: "row" }}
                divider={<Divider orientation="vertical" flexItem />}
                spacing={{ xs: 1, sm: 2.5 }}
                sx={{ width: "100%", minWidth: 0, justifyContent: "space-between" }}
              >
                <Box sx={{ minWidth: 0, flex: 1, overflow: "hidden" }}>
                  <Typography variant="caption" color="text.secondary" display="block">
                    File name
                  </Typography>
                  <Typography
                    variant="body2"
                    fontWeight={600}
                    noWrap
                    title={document.filename}
                  >
                    {document.filename}
                  </Typography>
                </Box>

                <Box sx={{ flexShrink: 0 }}>
                  <Typography variant="caption" color="text.secondary" display="block">
                    Size
                  </Typography>
                  <Typography variant="body2" fontWeight={600} noWrap>
                    {(document.fileSize / 1024).toFixed(1)} KB
                  </Typography>
                </Box>

                <Box sx={{ flexShrink: 0 }}>
                  <Typography variant="caption" color="text.secondary" display="block">
                    Uploaded
                  </Typography>
                  <Typography variant="body2" fontWeight={600} noWrap>
                    {new Date(document.uploadedAt).toLocaleDateString()}
                  </Typography>
                </Box>

                <Box sx={{ flexShrink: 0 }}>
                  <Typography variant="caption" color="text.secondary" display="block">
                    Status
                  </Typography>
                  <Typography variant="body2" fontWeight={600} noWrap>
                    {document.status}
                  </Typography>
                </Box>
              </Stack>
            </Paper>

            {/* Compact Horizontal Tip Banner */}
            <Paper
              elevation={0}
              sx={{
                px: 2,
                py: 1.5,
                border: "1px solid #DBEAFE",
                bgcolor: "#EFF6FF",
                borderRadius: 2.5,
                display: "flex",
                alignItems: "center",
                gap: 1.5,
                minWidth: 0
              }}
            >
              <InfoOutlinedIcon sx={{ color: "#2563EB", fontSize: 20, flexShrink: 0 }} />
              <Box sx={{ minWidth: 0 }}>
                <Typography variant="caption" fontWeight={700} color="#1E40AF" display="block">
                  Knowledge base tip
                </Typography>
                <Typography variant="caption" color="#1E40AF" lineHeight={1.4} display="block">
                  Keep extracted content accurate and structured—it is chunked for AI semantic search.
                </Typography>
              </Box>
            </Paper>
          </Box>

          {/* Full-Width Large Document Editor */}
          <Paper
            elevation={0}
            sx={{
              p: { xs: 2, md: 3 },
              border: "1px solid #E5E7EB",
              borderRadius: 3
            }}
          >
            <Stack
              direction="row"
              justifyContent="space-between"
              alignItems="center"
              mb={1.5}
            >
              <Box>
                <Typography variant="subtitle1" fontWeight={700}>
                  Extracted content
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  Review and edit the knowledge extracted from your document.
                </Typography>
              </Box>
            </Stack>

            <TextField
              fullWidth
              multiline
              minRows={26}
              maxRows={45}
              value={content}
              onChange={(e) => {
                setContent(e.target.value);
                setSuccess("");
              }}
              disabled={isProcessing || saving}
              placeholder="No extracted content available."
              sx={{
                "& .MuiOutlinedInput-root": {
                  bgcolor: "#FCFCFD",
                  alignItems: "flex-start",
                  fontFamily: "monospace",
                  fontSize: 14,
                  lineHeight: 1.8
                }
              }}
            />

            <Divider sx={{ my: 2 }} />

            <Stack
              direction={{ xs: "column", sm: "row" }}
              justifyContent="space-between"
              alignItems={{ xs: "flex-start", sm: "center" }}
              spacing={2}
            >
              <Typography variant="caption" color="text.secondary">
                {content.length.toLocaleString()} characters
                {hasChanges ? " • Unsaved changes" : " • All changes saved"}
              </Typography>

              <Stack direction="row" spacing={1}>
                <Button
                  variant="outlined"
                  startIcon={<RefreshIcon />}
                  disabled={!hasChanges || saving || isProcessing}
                  onClick={handleReset}
                  sx={{ textTransform: "none" }}
                >
                  Reset
                </Button>

                <Button
                  variant="contained"
                  startIcon={<SaveOutlinedIcon />}
                  disabled={!hasChanges || saving || isProcessing}
                  onClick={handleSave}
                  sx={{ textTransform: "none", boxShadow: "none" }}
                >
                  {saving ? "Saving..." : "Save changes"}
                </Button>
              </Stack>
            </Stack>
          </Paper>
        </Box>
      </Box>
    </Box>
  );
}
