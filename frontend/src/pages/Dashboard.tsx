import { useCallback, useEffect, useMemo, useState } from "react";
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
  LinearProgress,
  Paper,
  Stack,
  Tooltip,
  Typography,
} from "@mui/material";

import {
  Add,
  ArrowForward,
  ArticleOutlined,
  ChatOutlined,
  CloudUploadOutlined,
  DescriptionOutlined,
  Refresh,
  StorageOutlined,
  VisibilityOutlined,
} from "@mui/icons-material";

import Sidebar from "../pages/Sidebar";
import api from "../services/api";

interface DocumentItem {
  id: string;
  filename: string;
  originalFilename?: string;
  status: string;
  indexingStatus?: string;
  fileSize: number;
  uploadedAt: string;
}

interface ConversationItem {
  id: string;
  title?: string;
  createdAt?: string;
  updatedAt?: string;
  messageCount?: number;
}

interface ApiListResponse<T> {
  content?: T[];
  data?: T[];
  items?: T[];
}

function extractArray<T>(response: unknown): T[] {
  if (Array.isArray(response)) {
    return response as T[];
  }

  if (response && typeof response === "object") {
    const result = response as ApiListResponse<T>;

    if (Array.isArray(result.content)) return result.content;
    if (Array.isArray(result.data)) return result.data;
    if (Array.isArray(result.items)) return result.items;
  }

  return [];
}

function formatFileSize(bytes: number): string {
  if (!bytes || bytes <= 0) return "0 B";

  const units = ["B", "KB", "MB", "GB"];
  const index = Math.min(
    Math.floor(Math.log(bytes) / Math.log(1024)),
    units.length - 1
  );

  return `${(bytes / Math.pow(1024, index)).toFixed(1)} ${units[index]}`;
}

function formatDate(date?: string): string {
  if (!date) return "—";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) return "—";

  return parsedDate.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export default function Dashboard() {
  const navigate = useNavigate();

  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [conversations, setConversations] = useState<ConversationItem[]>([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const loadWorkspaceData = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setError("");

      const [docsRes, convsRes] = await Promise.allSettled([
        api.get("/documents"),
        api.get("/ai/conversations"),
      ]);

      let documentsFailed = false;
      let conversationsFailed = false;

      if (docsRes.status === "fulfilled") {
        const docs = extractArray<DocumentItem>(docsRes.value.data);

        setDocuments(
          docs.map((doc) => ({
            ...doc,
            filename:
              doc.filename ||
              doc.originalFilename ||
              "Untitled document",
            fileSize: Number(doc.fileSize) || 0,
            indexingStatus: doc.indexingStatus || "PENDING",
          }))
        );
      } else {
        documentsFailed = true;
        console.error(
          "Documents API error:",
          docsRes.reason?.response?.data || docsRes.reason
        );
      }

      if (convsRes.status === "fulfilled") {
        const convs = extractArray<ConversationItem>(
          convsRes.value.data
        );
        setConversations(convs);
      } else {
        conversationsFailed = true;
        console.error(
          "Conversations API error:",
          convsRes.reason?.response?.data || convsRes.reason
        );
      }

      if (documentsFailed && conversationsFailed) {
        setError("Unable to load workspace data. Please try again.");
      } else if (documentsFailed) {
        setError("Unable to load documents. Conversation data is available.");
      } else if (conversationsFailed) {
        setError("Unable to load conversations. Document data is available.");
      }
    } catch (err) {
      console.error("Dashboard API error:", err);
      setError("Unable to load workspace overview.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadWorkspaceData();

    const interval = window.setInterval(() => {
      loadWorkspaceData(true);
    }, 15000);

    return () => window.clearInterval(interval);
  }, [loadWorkspaceData]);

  const totalDocuments = documents.length;

  const totalStorageBytes = useMemo(
    () =>
      documents.reduce(
        (sum, doc) => sum + (doc.fileSize || 0),
        0
      ),
    [documents]
  );

  const indexedDocuments = useMemo(
    () =>
      documents.filter(
        (doc) => doc.indexingStatus?.toUpperCase() === "COMPLETED"
      ).length,
    [documents]
  );

  const latestUpload = useMemo(
    () =>
      [...documents].sort(
        (a, b) =>
          new Date(b.uploadedAt).getTime() -
          new Date(a.uploadedAt).getTime()
      )[0],
    [documents]
  );

  const latestConversation = useMemo(
    () =>
      [...conversations].sort(
        (a, b) =>
          new Date(b.updatedAt || b.createdAt || 0).getTime() -
          new Date(a.updatedAt || a.createdAt || 0).getTime()
      )[0],
    [conversations]
  );

  const recentDocuments = useMemo(
    () =>
      [...documents]
        .sort(
          (a, b) =>
            new Date(b.uploadedAt).getTime() -
            new Date(a.uploadedAt).getTime()
        )
        .slice(0, 5),
    [documents]
  );

  const recentConversations = useMemo(
    () =>
      [...conversations]
        .sort(
          (a, b) =>
            new Date(
              b.updatedAt || b.createdAt || 0
            ).getTime() -
            new Date(
              a.updatedAt || a.createdAt || 0
            ).getTime()
        )
        .slice(0, 5),
    [conversations]
  );

  return (
    <Box sx={{ display: "flex", minHeight: "100vh", bgcolor: "#F4F6FA" }}>
      <Sidebar />

      <Box
        component="main"
        sx={{
          flexGrow: 1,
          minWidth: 0,
        }}
      >
        {/* Elevated Top Header */}
        <Box
          sx={{
            px: { xs: 2, md: 4 },
            py: 2.25,
            background: "linear-gradient(135deg, #FFFFFF 0%, #F8FAFC 100%)",
            borderBottom: "1px solid #E2E8F0",
            display: "flex",
            flexDirection: { xs: "column", sm: "row" },
            alignItems: { xs: "flex-start", sm: "center" },
            justifyContent: "space-between",
            gap: 2,
          }}
        >
          <Box sx={{ minWidth: 0 }}>
            <Typography variant="h5" fontWeight={750} color="#0F172A">
              Workspace Dashboard
            </Typography>
            <Typography variant="body2" color="#64748B" sx={{ mt: 0.25 }}>
              Centralized overview of your enterprise documents and AI assistant activity
            </Typography>
          </Box>

          <Stack direction="row" spacing={1.25} alignItems="center" sx={{ flexShrink: 0 }}>
            <Tooltip title="Refresh dashboard">
              <span>
                <IconButton
                  size="small"
                  onClick={() => loadWorkspaceData(true)}
                  disabled={refreshing}
                  sx={{
                    bgcolor: "#FFFFFF",
                    border: "1px solid #E2E8F0",
                    borderRadius: 2,
                    p: 0.9,
                  }}
                >
                  <Refresh fontSize="small" />
                </IconButton>
              </span>
            </Tooltip>

            <Button
              variant="outlined"
              size="small"
              startIcon={<CloudUploadOutlined sx={{ fontSize: 17 }} />}
              onClick={() => navigate("/documents")}
              sx={{
                textTransform: "none",
                fontWeight: 600,
                borderRadius: 2,
                height: 36,
                px: 1.75,
                whiteSpace: "nowrap",
                borderColor: "#CBD5E1",
                color: "#334155",
                bgcolor: "#FFFFFF",
                "&:hover": {
                  borderColor: "#94A3B8",
                  bgcolor: "#F8FAFC",
                },
              }}
            >
              Upload Document
            </Button>

            <Button
              variant="contained"
              size="small"
              endIcon={<ArrowForward sx={{ fontSize: 17 }} />}
              onClick={() => navigate("/chat")}
              sx={{
                textTransform: "none",
                fontWeight: 600,
                borderRadius: 2,
                height: 36,
                px: 2,
                whiteSpace: "nowrap",
                bgcolor: "#2563EB",
                boxShadow: "none",
                "&:hover": {
                  bgcolor: "#1D4ED8",
                  boxShadow: "none",
                },
              }}
            >
              Open AI Chat
            </Button>
          </Stack>
        </Box>

        {refreshing && <LinearProgress />}

        <Box sx={{ p: { xs: 2, md: 4 }, maxWidth: 1400, mx: "auto" }}>
          {error && (
            <Alert
              severity="warning"
              sx={{ mb: 3, borderRadius: 2 }}
              action={
                <Button
                  color="inherit"
                  size="small"
                  onClick={() => loadWorkspaceData(true)}
                >
                  Retry
                </Button>
              }
            >
              {error}
            </Alert>
          )}

          {loading ? (
            <Box
              display="flex"
              justifyContent="center"
              alignItems="center"
              minHeight="50vh"
            >
              <CircularProgress />
            </Box>
          ) : (
            <Stack spacing={3}>
              {/* Dual Primary Domain Overview Cards: Documents Overview + AI Chat Overview */}
              <Box
                sx={{
                  display: "grid",
                  gridTemplateColumns: {
                    xs: "1fr",
                    md: "repeat(2, minmax(0, 1fr))",
                  },
                  gap: 2.5,
                }}
              >
                {/* Documents Overview Card */}
                <Paper
                  elevation={0}
                  sx={{
                    p: 2.75,
                    borderRadius: 3,
                    border: "1px solid #E2E8F0",
                    background:
                      "linear-gradient(135deg, #FFFFFF 0%, #EFF6FF 100%)",
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "space-between",
                    minWidth: 0,
                    overflow: "hidden",
                    boxSizing: "border-box",
                  }}
                >
                  <Box
                    sx={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "flex-start",
                      gap: 2,
                      minWidth: 0,
                    }}
                  >
                    <Box sx={{ flex: 1, minWidth: 0 }}>
                      <Chip
                        size="small"
                        label="Knowledge Repository"
                        sx={{
                          mb: 1.25,
                          height: 22,
                          fontSize: 11,
                          fontWeight: 700,
                          bgcolor: "#DBEAFE",
                          color: "#1D4ED8",
                        }}
                      />
                      <Typography variant="h6" fontWeight={750} color="#0F172A">
                        Documents Overview
                      </Typography>
                      <Typography
                        variant="body2"
                        color="#475569"
                        sx={{ mt: 0.5 }}
                      >
                        Manage, edit, and organize the reference files powering your AI knowledge base.
                      </Typography>
                    </Box>

                    <Avatar
                      sx={{
                        width: 46,
                        height: 46,
                        borderRadius: 2.5,
                        bgcolor: "#2563EB",
                        color: "#FFFFFF",
                        flexShrink: 0,
                      }}
                    >
                      <StorageOutlined />
                    </Avatar>
                  </Box>

                  <Box
                    sx={{
                      mt: 2.5,
                      pt: 2,
                      borderTop: "1px solid #DBEAFE",
                      display: "grid",
                      gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
                      gap: 1.5,
                    }}
                  >
                    <Box sx={{ minWidth: 0 }}>
                      <Typography variant="caption" color="#64748B" display="block">
                        Total Files
                      </Typography>
                      <Typography variant="h5" fontWeight={750} color="#0F172A">
                        {totalDocuments}
                      </Typography>
                    </Box>

                    <Box sx={{ minWidth: 0 }}>
                      <Typography variant="caption" color="#64748B" display="block">
                        Storage Used
                      </Typography>
                      <Typography variant="h5" fontWeight={750} color="#0F172A">
                        {formatFileSize(totalStorageBytes)}
                      </Typography>
                    </Box>

                    <Box sx={{ minWidth: 0 }}>
                      <Typography variant="caption" color="#64748B" display="block">
                        Search Ready
                      </Typography>
                      <Typography variant="h5" fontWeight={750} color="#1D4ED8">
                        {indexedDocuments}/{totalDocuments}
                      </Typography>
                    </Box>
                  </Box>

                  <Box
                    sx={{
                      mt: 2.25,
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: 1.5,
                      minWidth: 0,
                    }}
                  >
                    <Typography
                      variant="caption"
                      color="#64748B"
                      noWrap
                      sx={{ flex: 1, minWidth: 0 }}
                    >
                      {latestUpload
                        ? `Latest: ${latestUpload.filename}`
                        : "Check full file statuses in Knowledge Management"}
                    </Typography>

                    <Button
                      size="small"
                      endIcon={<ArrowForward fontSize="small" />}
                      onClick={() => navigate("/documents")}
                      sx={{
                        textTransform: "none",
                        fontWeight: 700,
                        color: "#2563EB",
                        flexShrink: 0,
                        whiteSpace: "nowrap",
                        px: 1.25,
                        minWidth: "auto",
                      }}
                    >
                      Go to Docs
                    </Button>
                  </Box>
                </Paper>

                {/* AI Chat Section Overview Card */}
                <Paper
                  elevation={0}
                  sx={{
                    p: 2.75,
                    borderRadius: 3,
                    border: "1px solid #E2E8F0",
                    background:
                      "linear-gradient(135deg, #FFFFFF 0%, #F0FDF4 100%)",
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "space-between",
                    minWidth: 0,
                    overflow: "hidden",
                    boxSizing: "border-box",
                  }}
                >
                  <Box
                    sx={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "flex-start",
                      gap: 2,
                      minWidth: 0,
                    }}
                  >
                    <Box sx={{ flex: 1, minWidth: 0 }}>
                      <Chip
                        size="small"
                        label="AI Assistant"
                        sx={{
                          mb: 1.25,
                          height: 22,
                          fontSize: 11,
                          fontWeight: 700,
                          bgcolor: "#DCFCE7",
                          color: "#15803D",
                        }}
                      />
                      <Typography variant="h6" fontWeight={750} color="#0F172A">
                        AI Chat Overview
                      </Typography>
                      <Typography
                        variant="body2"
                        color="#475569"
                        sx={{ mt: 0.5 }}
                      >
                        Ask questions and get source-cited answers grounded in your indexed documents.
                      </Typography>
                    </Box>

                    <Avatar
                      sx={{
                        width: 46,
                        height: 46,
                        borderRadius: 2.5,
                        bgcolor: "#16A34A",
                        color: "#FFFFFF",
                        flexShrink: 0,
                      }}
                    >
                      <ChatOutlined />
                    </Avatar>
                  </Box>

                  <Box
                    sx={{
                      mt: 2.5,
                      pt: 2,
                      borderTop: "1px solid #DCFCE7",
                      display: "grid",
                      gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
                      gap: 1.5,
                    }}
                  >
                    <Box sx={{ minWidth: 0 }}>
                      <Typography variant="caption" color="#64748B" display="block">
                        Conversations
                      </Typography>
                      <Typography variant="h5" fontWeight={750} color="#0F172A">
                        {conversations.length}
                      </Typography>
                    </Box>

                    <Box sx={{ minWidth: 0 }}>
                      <Typography variant="caption" color="#64748B" display="block">
                        Last Activity
                      </Typography>
                      <Typography
                        variant="body1"
                        fontWeight={700}
                        color="#0F172A"
                        sx={{ mt: 0.5 }}
                      >
                        {latestConversation
                          ? formatDate(
                              latestConversation.updatedAt ||
                                latestConversation.createdAt
                            )
                          : "No sessions yet"}
                      </Typography>
                    </Box>
                  </Box>

                  <Box
                    sx={{
                      mt: 2.25,
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: 1.5,
                      minWidth: 0,
                    }}
                  >
                    <Typography
                      variant="caption"
                      color="#64748B"
                      noWrap
                      sx={{ flex: 1, minWidth: 0 }}
                    >
                      Start a new thread or resume a previous session
                    </Typography>

                    <Button
                      size="small"
                      endIcon={<ArrowForward fontSize="small" />}
                      onClick={() => navigate("/chat")}
                      sx={{
                        textTransform: "none",
                        fontWeight: 700,
                        color: "#15803D",
                        flexShrink: 0,
                        whiteSpace: "nowrap",
                        px: 1.25,
                        minWidth: "auto",
                      }}
                    >
                      Start Chatting
                    </Button>
                  </Box>
                </Paper>
              </Box>

              {/* Aligned Two-Column Activity Feeds: Recent Documents + Recent Conversations */}
              <Box
                sx={{
                  display: "grid",
                  gridTemplateColumns: {
                    xs: "1fr",
                    md: "repeat(2, minmax(0, 1fr))",
                  },
                  gap: 2.5,
                  alignItems: "stretch",
                }}
              >
                {/* Recent Documents Card */}
                <Paper
                  elevation={0}
                  sx={{
                    border: "1px solid #E2E8F0",
                    borderRadius: 3,
                    bgcolor: "#FFFFFF",
                    minWidth: 0,
                    overflow: "hidden",
                    boxSizing: "border-box",
                    display: "flex",
                    flexDirection: "column",
                  }}
                >
                  <Box
                    sx={{
                      px: 2.75,
                      py: 2,
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: 1.5,
                      minWidth: 0,
                      width: "100%",
                      boxSizing: "border-box",
                    }}
                  >
                    <Box sx={{ flex: 1, minWidth: 0 }}>
                      <Typography
                        variant="subtitle1"
                        fontWeight={750}
                        color="#0F172A"
                        noWrap
                      >
                        Recent Documents
                      </Typography>
                      <Typography
                        variant="caption"
                        color="#64748B"
                        display="block"
                        noWrap
                      >
                        select document to inspect or edit extracted text
                      </Typography>
                    </Box>

                    <Button
                      size="small"
                      variant="outlined"
                      endIcon={<VisibilityOutlined sx={{ fontSize: 15 }} />}
                      onClick={() => navigate("/documents")}
                      sx={{
                        textTransform: "none",
                        fontWeight: 600,
                        fontSize: 12.5,
                        borderRadius: 2,
                        px: 1.5,
                        py: 0.5,
                        minWidth: "auto",
                        flexShrink: 0,
                        whiteSpace: "nowrap",
                        borderColor: "#CBD5E1",
                        color: "#334155",
                        "&:hover": {
                          borderColor: "#2563EB",
                          color: "#2563EB",
                          bgcolor: "#EFF6FF",
                        },
                      }}
                    >
                      View All
                    </Button>
                  </Box>

                  <Divider />

                  {recentDocuments.length === 0 ? (
                    <Box textAlign="center" py={6} px={2}>
                      <ArticleOutlined
                        sx={{ fontSize: 42, color: "text.disabled" }}
                      />
                      <Typography fontWeight={600} color="text.secondary" sx={{ mt: 1 }}>
                        No documents uploaded yet
                      </Typography>
                      <Button
                        size="small"
                        startIcon={<Add />}
                        onClick={() => navigate("/documents")}
                        sx={{ mt: 1.5, textTransform: "none", fontWeight: 600 }}
                      >
                        Upload your first document
                      </Button>
                    </Box>
                  ) : (
                    <Stack divider={<Divider flexItem />}>
                      {recentDocuments.map((doc) => (
                        <Box
                          key={doc.id}
                          onClick={() => navigate(`/documents/${doc.id}`)}
                          sx={{
                            px: 2.75,
                            py: 1.75,
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "space-between",
                            gap: 2,
                            minWidth: 0,
                            cursor: "pointer",
                            transition: "background-color 0.15s ease",
                            "&:hover": { bgcolor: "#F8FAFC" },
                          }}
                        >
                          <Stack
                            direction="row"
                            spacing={1.5}
                            alignItems="center"
                            sx={{ flex: 1, minWidth: 0 }}
                          >
                            <Avatar
                              variant="rounded"
                              sx={{
                                width: 34,
                                height: 34,
                                bgcolor: "#EFF6FF",
                                color: "#2563EB",
                                borderRadius: 1.75,
                                flexShrink: 0,
                              }}
                            >
                              <DescriptionOutlined sx={{ fontSize: 18 }} />
                            </Avatar>

                            <Box sx={{ flex: 1, minWidth: 0 }}>
                              <Typography
                                variant="body2"
                                fontWeight={600}
                                color="#0F172A"
                                noWrap
                                title={doc.filename}
                              >
                                {doc.filename}
                              </Typography>
                              <Typography
                                variant="caption"
                                color="#64748B"
                                display="block"
                                noWrap
                              >
                                {formatFileSize(doc.fileSize)} · Uploaded{" "}
                                {formatDate(doc.uploadedAt)}
                              </Typography>
                            </Box>
                          </Stack>

                          <ArrowForward
                            sx={{ fontSize: 16, color: "#94A3B8", flexShrink: 0 }}
                          />
                        </Box>
                      ))}
                    </Stack>
                  )}
                </Paper>

                {/* Recent AI Conversations Card */}
                <Paper
                  elevation={0}
                  sx={{
                    border: "1px solid #E2E8F0",
                    borderRadius: 3,
                    bgcolor: "#FFFFFF",
                    minWidth: 0,
                    overflow: "hidden",
                    boxSizing: "border-box",
                    display: "flex",
                    flexDirection: "column",
                  }}
                >
                  <Box
                    sx={{
                      px: 2.75,
                      py: 2,
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: 1.5,
                      minWidth: 0,
                      width: "100%",
                      boxSizing: "border-box",
                    }}
                  >
                    <Box sx={{ flex: 1, minWidth: 0 }}>
                      <Typography
                        variant="subtitle1"
                        fontWeight={750}
                        color="#0F172A"
                        noWrap
                      >
                        Recent Conversations
                      </Typography>
                      <Typography
                        variant="caption"
                        color="#64748B"
                        display="block"
                        noWrap
                      >
                        Resume your latest AI knowledge sessions
                      </Typography>
                    </Box>

                    <Button
                      size="small"
                      variant="outlined"
                      startIcon={<Add sx={{ fontSize: 16 }} />}
                      onClick={() => navigate("/chat")}
                      sx={{
                        textTransform: "none",
                        fontWeight: 600,
                        fontSize: 12.5,
                        borderRadius: 2,
                        px: 1.5,
                        py: 0.5,
                        minWidth: "auto",
                        flexShrink: 0,
                        whiteSpace: "nowrap",
                        borderColor: "#CBD5E1",
                        color: "#334155",
                        "&:hover": {
                          borderColor: "#16A34A",
                          color: "#15803D",
                          bgcolor: "#F0FDF4",
                        },
                      }}
                    >
                      New Chat
                    </Button>
                  </Box>

                  <Divider />

                  {recentConversations.length === 0 ? (
                    <Box textAlign="center" py={6} px={2}>
                      <ChatOutlined
                        sx={{ fontSize: 42, color: "text.disabled" }}
                      />
                      <Typography fontWeight={600} color="text.secondary" sx={{ mt: 1 }}>
                        No conversations yet
                      </Typography>
                      <Button
                        size="small"
                        onClick={() => navigate("/chat")}
                        sx={{ mt: 1.5, textTransform: "none", fontWeight: 600 }}
                      >
                        Start a conversation
                      </Button>
                    </Box>
                  ) : (
                    <Stack divider={<Divider flexItem />}>
                      {recentConversations.map((conversation) => (
                        <Box
                          key={conversation.id}
                          onClick={() => navigate("/chat")}
                          sx={{
                            px: 2.75,
                            py: 1.75,
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "space-between",
                            gap: 2,
                            minWidth: 0,
                            cursor: "pointer",
                            transition: "background-color 0.15s ease",
                            "&:hover": { bgcolor: "#F8FAFC" },
                          }}
                        >
                          <Stack
                            direction="row"
                            spacing={1.5}
                            alignItems="center"
                            sx={{ flex: 1, minWidth: 0 }}
                          >
                            <Avatar
                              variant="rounded"
                              sx={{
                                width: 34,
                                height: 34,
                                bgcolor: "#F0FDF4",
                                color: "#16A34A",
                                borderRadius: 1.75,
                                flexShrink: 0,
                              }}
                            >
                              <ChatOutlined sx={{ fontSize: 18 }} />
                            </Avatar>

                            <Box sx={{ flex: 1, minWidth: 0 }}>
                              <Typography
                                variant="body2"
                                fontWeight={600}
                                color="#0F172A"
                                noWrap
                                title={conversation.title || "New Conversation"}
                              >
                                {conversation.title || "New Conversation"}
                              </Typography>
                              <Typography
                                variant="caption"
                                color="#64748B"
                                display="block"
                                noWrap
                              >
                                Updated{" "}
                                {formatDate(
                                  conversation.updatedAt ||
                                    conversation.createdAt
                                )}
                              </Typography>
                            </Box>
                          </Stack>

                          <ArrowForward
                            sx={{ fontSize: 16, color: "#94A3B8", flexShrink: 0 }}
                          />
                        </Box>
                      ))}
                    </Stack>
                  )}
                </Paper>
              </Box>
            </Stack>
          )}
        </Box>
      </Box>
    </Box>
  );
}
