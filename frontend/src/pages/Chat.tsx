import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  Alert,
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Avatar,
  Box,
  Button,
  Chip,
  CircularProgress,
  Divider,
  Drawer,
  IconButton,
  InputAdornment,
  List,
  ListItemButton,
  ListItemText,
  Paper,
  Skeleton,
  Stack,
  TextField,
  Tooltip,
  Typography,
  useMediaQuery,
  useTheme,
} from "@mui/material";

import AddIcon from "@mui/icons-material/Add";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import AutoAwesomeOutlinedIcon from "@mui/icons-material/AutoAwesomeOutlined";
import ContentCopyIcon from "@mui/icons-material/ContentCopy";
import CheckIcon from "@mui/icons-material/Check";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutlineOutlined";
import DescriptionOutlinedIcon from "@mui/icons-material/DescriptionOutlined";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import MenuIcon from "@mui/icons-material/Menu";
import OpenInNewIcon from "@mui/icons-material/OpenInNew";
import PersonOutlineIcon from "@mui/icons-material/PersonOutlineOutlined";
import SearchIcon from "@mui/icons-material/Search";
import SendIcon from "@mui/icons-material/Send";
import SmartToyOutlinedIcon from "@mui/icons-material/SmartToyOutlined";

import api from "../services/api";

export interface Conversation {
  id: string;
  title: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface ChatSource {
  documentId: string;
  chunkId: string | null;
  filename: string;
  content: string;
  similarity: number;
}

export interface ChatMessage {
  id: string;
  role: "USER" | "ASSISTANT";
  content: string;
  createdAt?: string;
  sources: ChatSource[];
}

export interface ConversationDetail {
  id: string;
  title: string;
  messages: ChatMessage[];
}

const HISTORY_DRAWER_WIDTH = 280;
const DEFAULT_TOP_K = 1;

function normalizeSource(raw: any): ChatSource {
  return {
    documentId: raw?.documentId || raw?.document_id || raw?.id || "",
    chunkId: raw?.chunkId || raw?.chunk_id || null,
    filename:
      raw?.filename ||
      raw?.fileName ||
      raw?.documentName ||
      raw?.document?.filename ||
      "Document",
    content: raw?.content || raw?.text || raw?.chunkContent || raw?.snippet || "",
    similarity:
      typeof raw?.similarity === "number"
        ? raw.similarity
        : typeof raw?.score === "number"
        ? raw.score
        : 0,
  };
}

function normalizeMessage(raw: any): ChatMessage {
  const rawSources =
    raw?.sources ||
    raw?.citations ||
    raw?.sourceDocuments ||
    raw?.retrievedSources ||
    raw?.chunks ||
    [];

  return {
    id: raw?.id || crypto.randomUUID(),
    role: ((raw?.role || "ASSISTANT").toUpperCase() === "USER"
      ? "USER"
      : "ASSISTANT") as "USER" | "ASSISTANT",
    content: raw?.content || raw?.answer || "",
    createdAt: raw?.createdAt,
    sources: Array.isArray(rawSources) ? rawSources.map(normalizeSource) : [],
  };
}

const conversationService = {
  list: async (): Promise<Conversation[]> => {
    const { data } = await api.get<Conversation[]>("/ai/conversations");
    return data;
  },

  create: async (title: string): Promise<Conversation> => {
    const { data } = await api.post<Conversation>("/ai/conversations", { title });
    return data;
  },

  getById: async (id: string): Promise<ConversationDetail> => {
    const { data } = await api.get<ConversationDetail>(`/ai/conversations/${id}`);
    return data;
  },

  remove: async (id: string): Promise<void> => {
    await api.delete(`/ai/conversations/${id}`);
  },
};

function extractErrorMessage(err: any, fallback: string): string {
  if (err?.response?.status === 404) {
    return "Conversation not found or you do not have access to it.";
  }
  return err?.response?.data?.message || err?.message || fallback;
}

function buildConversationTitle(question: string): string {
  const cleaned = question.replace(/\s+/g, " ").trim();
  return cleaned.length > 48
    ? `${cleaned.slice(0, 48)}...`
    : cleaned || "New conversation";
}

interface MessageBubbleProps {
  message: ChatMessage;
  onOpenDocument: (documentId: string) => void;
}

const MessageBubble: React.FC<MessageBubbleProps> = ({
  message,
  onOpenDocument,
}) => {
  const [copied, setCopied] = useState(false);
  const isUser = message.role === "USER";

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(message.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API unavailable
    }
  };

  return (
    <Box
      sx={{
        display: "flex",
        width: "100%",
        justifyContent: isUser ? "flex-end" : "flex-start",
      }}
    >
      <Box
        sx={{
          display: "flex",
          flexDirection: isUser ? "row-reverse" : "row",
          alignItems: "flex-start",
          gap: 1.5,
          maxWidth: { xs: "92%", sm: "80%" },
          ml: isUser ? "auto" : 0,
          mr: isUser ? 0 : "auto",
        }}
      >
        <Avatar
          sx={{
            width: 34,
            height: 34,
            bgcolor: isUser ? "#0F172A" : "#2563EB",
            color: "#ffffff",
            flexShrink: 0,
            mt: 0.25,
            boxShadow: isUser
              ? "0 2px 6px rgba(15, 23, 42, 0.16)"
              : "0 2px 6px rgba(37, 99, 235, 0.22)",
          }}
        >
          {isUser ? (
            <PersonOutlineIcon fontSize="small" />
          ) : (
            <SmartToyOutlinedIcon fontSize="small" />
          )}
        </Avatar>

        <Box sx={{ minWidth: 0 }}>
          <Stack
            direction="row"
            spacing={1}
            alignItems="center"
            justifyContent={isUser ? "flex-end" : "flex-start"}
            sx={{ mb: 0.5, px: 0.5 }}
          >
            <Typography fontSize={11.5} fontWeight={600} color="#64748B">
              {isUser ? "You" : "AI Assistant"}
            </Typography>
            {message.createdAt && (
              <Typography fontSize={11} color="#94A3B8">
                {new Date(message.createdAt).toLocaleTimeString([], {
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </Typography>
            )}
          </Stack>

          <Paper
            elevation={0}
            sx={{
              px: 2.25,
              py: 1.5,
              borderRadius: isUser
                ? "18px 4px 18px 18px"
                : "4px 18px 18px 18px",
              bgcolor: isUser ? "#2563EB" : "#ffffff",
              color: isUser ? "#ffffff" : "#0F172A",
              border: isUser ? "none" : "1px solid #E2E8F0",
              boxShadow: isUser
                ? "0 2px 8px rgba(37, 99, 235, 0.18)"
                : "0 1px 3px rgba(15, 23, 42, 0.04)",
            }}
          >
            <Stack
              direction="row"
              justifyContent="space-between"
              alignItems="flex-start"
              spacing={1.5}
            >
              <Typography
                fontSize={13.75}
                lineHeight={1.65}
                sx={{
                  display: "block",
                  minWidth: 0,
                  maxWidth: "100%",
                  whiteSpace: "pre-wrap",
                  overflowWrap: "anywhere",
                  wordBreak: "normal",
                  flex: "1 1 0%",
                }}
              >
                {message.content}
              </Typography>

              {!isUser && message.content && (
                <Tooltip title={copied ? "Copied" : "Copy response"}>
                  <IconButton
                    size="small"
                    onClick={handleCopy}
                    sx={{ mt: -0.5, mr: -0.5, color: "#64748B" }}
                  >
                    {copied ? (
                      <CheckIcon sx={{ fontSize: 15, color: "#16A34A" }} />
                    ) : (
                      <ContentCopyIcon sx={{ fontSize: 15 }} />
                    )}
                  </IconButton>
                </Tooltip>
              )}
            </Stack>

            {!isUser &&
              Array.isArray(message.sources) &&
              message.sources.length > 0 && (
                <Accordion
                  disableGutters
                  elevation={0}
                  defaultExpanded={false}
                  sx={{
                    mt: 1.5,
                    borderTop: "1px solid #E2E8F0",
                    bgcolor: "transparent",
                    "&:before": { display: "none" },
                  }}
                >
                  <AccordionSummary
                    expandIcon={<ExpandMoreIcon sx={{ fontSize: 19 }} />}
                    sx={{
                      minHeight: 40,
                      px: 0,
                      "& .MuiAccordionSummary-content": {
                        my: 0.75,
                        alignItems: "center",
                      },
                    }}
                  >
                    <Stack direction="row" alignItems="center" spacing={0.75}>
                      <DescriptionOutlinedIcon
                        sx={{ fontSize: 15, color: "#2563EB" }}
                      />
                      <Typography
                        variant="caption"
                        fontWeight={700}
                        color="#475569"
                        sx={{ letterSpacing: 0.4 }}
                      >
                        SOURCES USED ({message.sources.length})
                      </Typography>
                    </Stack>
                  </AccordionSummary>

                  <AccordionDetails sx={{ px: 0, pt: 0.5, pb: 0 }}>
                    <Stack spacing={1}>
                      {message.sources.map((source, idx) => {
                        const similarityPct =
                          typeof source.similarity === "number"
                            ? (source.similarity * 100).toFixed(1)
                            : "0.0";

                        return (
                          <Paper
                            key={source.chunkId || `${source.documentId}-${idx}`}
                            variant="outlined"
                            sx={{
                              p: 1.5,
                              borderRadius: 2,
                              bgcolor: "#F8FAFC",
                              borderColor: "#E2E8F0",
                            }}
                          >
                            <Stack
                              direction="row"
                              justifyContent="space-between"
                              alignItems="center"
                              spacing={1}
                            >
                              <Typography
                                fontSize={12.5}
                                fontWeight={600}
                                color="#0F172A"
                                noWrap
                                title={source.filename}
                                sx={{ minWidth: 0 }}
                              >
                                [{idx + 1}] {source.filename}
                              </Typography>

                              {typeof source.similarity === "number" && (
                                <Chip
                                  label={`${similarityPct}% match`}
                                  size="small"
                                  color={
                                    source.similarity >= 0.8
                                      ? "success"
                                      : "default"
                                  }
                                  variant="outlined"
                                  sx={{
                                    height: 20,
                                    fontSize: 10.5,
                                    fontWeight: 600,
                                    flexShrink: 0,
                                  }}
                                />
                              )}
                            </Stack>

                            {source.content && (
                              <Typography
                                variant="body2"
                                color="text.secondary"
                                sx={{
                                  mt: 1,
                                  fontSize: 12,
                                  lineHeight: 1.6,
                                  whiteSpace: "pre-wrap",
                                  overflowWrap: "anywhere",
                                }}
                              >
                                {source.content}
                              </Typography>
                            )}

                            <Button
                              size="small"
                              endIcon={<OpenInNewIcon sx={{ fontSize: 13 }} />}
                              onClick={() => onOpenDocument(source.documentId)}
                              sx={{
                                mt: 1,
                                textTransform: "none",
                                fontSize: 12,
                                fontWeight: 600,
                                py: 0.25,
                                px: 1,
                                minWidth: 0,
                              }}
                            >
                              Open document
                            </Button>
                          </Paper>
                        );
                      })}
                    </Stack>
                  </AccordionDetails>
                </Accordion>
              )}
          </Paper>
        </Box>
      </Box>
    </Box>
  );
};

export default function Chat() {
  const navigate = useNavigate();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("md"));

  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selectedConversationId, setSelectedConversationId] = useState<
    string | null
  >(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);

  const [question, setQuestion] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [topK, setTopK] = useState<number>(DEFAULT_TOP_K);

  const [historyLoading, setHistoryLoading] = useState(true);
  const [conversationLoading, setConversationLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  const [historyOpen, setHistoryOpen] = useState(!isMobile);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setHistoryOpen(!isMobile);
  }, [isMobile]);

  useEffect(() => {
    const el = scrollContainerRef.current;
    if (!el) return;
    el.scrollTo({
      top: el.scrollHeight,
      behavior: sending ? "smooth" : "auto",
    });
  }, [messages, sending]);

  const loadConversations = useCallback(async (silent = false) => {
    try {
      if (!silent) setHistoryLoading(true);
      const data = await conversationService.list();
      setConversations(Array.isArray(data) ? data : []);
    } catch (err: any) {
      setError(
        extractErrorMessage(err, "Unable to load conversation history.")
      );
    } finally {
      if (!silent) setHistoryLoading(false);
    }
  }, []);

  useEffect(() => {
    loadConversations();
  }, [loadConversations]);

  const handleSelectConversation = async (id: string) => {
    if (sending || id === selectedConversationId) {
      if (isMobile) setHistoryOpen(false);
      return;
    }

    try {
      setConversationLoading(true);
      setError("");

      const detail = await conversationService.getById(id);
      setSelectedConversationId(detail.id);
      setMessages(
        Array.isArray(detail.messages)
          ? detail.messages.map(normalizeMessage)
          : []
      );

      if (isMobile) setHistoryOpen(false);
    } catch (err: any) {
      setError(extractErrorMessage(err, "Unable to load this conversation."));
      if (err?.response?.status === 404) {
        setConversations((prev) => prev.filter((item) => item.id !== id));
        if (selectedConversationId === id) {
          setSelectedConversationId(null);
          setMessages([]);
        }
      }
    } finally {
      setConversationLoading(false);
    }
  };

  const createNewConversation = async (
    title = "New conversation"
  ): Promise<string | null> => {
    try {
      setError("");
      const created = await conversationService.create(title);
      setConversations((prev) => [created, ...prev]);
      setSelectedConversationId(created.id);
      setMessages([]);
      return created.id;
    } catch (err: any) {
      setError(extractErrorMessage(err, "Unable to create a conversation."));
      return null;
    }
  };

  const handleNewChat = () => {
    if (sending || conversationLoading) return;
    setSelectedConversationId(null);
    setMessages([]);
    setError("");
    if (isMobile) setHistoryOpen(false);
  };

  const handleDeleteConversation = async (
    id: string,
    event: React.MouseEvent
  ) => {
    event.stopPropagation();
    if (sending) return;

    const confirmed = window.confirm(
      "Are you sure you want to delete this conversation?"
    );
    if (!confirmed) return;

    try {
      await conversationService.remove(id);
      setConversations((prev) => prev.filter((item) => item.id !== id));

      if (selectedConversationId === id) {
        setSelectedConversationId(null);
        setMessages([]);
      }
    } catch (err: any) {
      setError(extractErrorMessage(err, "Unable to delete conversation."));
    }
  };

  const streamMessage = async (
    conversationId: string,
    questionText: string,
    chunksTopK: number,
    assistantMessageId: string
  ): Promise<ChatSource[]> => {
    const token = sessionStorage.getItem("accessToken");
    const baseUrl = (import.meta.env.VITE_API_BASE_URL || "").replace(/\/$/, "");

    const response = await fetch(
      `${baseUrl}/ai/conversations/${conversationId}/messages/stream`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "text/event-stream",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          question: questionText,
          topK: chunksTopK,
        }),
      }
    );

    if (!response.ok) {
      const errorBody = await response.text();
      throw new Error(errorBody || "Streaming request failed");
    }

    if (!response.body) {
      throw new Error("Streaming response body is unavailable");
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder("utf-8");

    let buffer = "";
    let completed = false;
    let receivedContent = false;
    let streamedSources: ChatSource[] = [];

    // Append each received token to the existing optimistic assistant message.
    const appendToken = (tokenText: string) => {
      if (!tokenText) return;
      receivedContent = true;

      setMessages((previous) =>
        previous.map((msg) =>
          msg.id === assistantMessageId
            ? { ...msg, content: msg.content + tokenText }
            : msg
        )
      );
    };

    const processEvent = (eventBlock: string) => {
      if (!eventBlock.trim()) return;

      let eventName = "";
      const dataLines: string[] = [];

      for (const line of eventBlock.split(/\r?\n/)) {
        // Ignore SSE comments/keep-alive lines.
        if (!line || line.startsWith(":")) continue;

        if (line.startsWith("event:")) {
          eventName = line.slice(6).trim();
        } else if (line.startsWith("data:")) {
          // SSE permits one optional space after the colon.
          dataLines.push(line.slice(5).replace(/^ /, ""));
        }
      }

      if (dataLines.length === 0) return;

      // IMPORTANT: Do not trim SSE data. A token can legitimately be " "
      // and trimming it would concatenate adjacent words in the rendered answer.
      const data = dataLines.join("\n");
      if (data.length === 0) return;

      const controlData = data.trim();

      // Support both named SSE events and default "message" events.
      let payload: any = data;
      try {
        payload = JSON.parse(data);
      } catch {
        // Plain-text data is a valid token payload too.
      }

      const payloadEvent =
        typeof payload === "object" && payload !== null
          ? payload.type || payload.event || payload.eventType || ""
          : "";

      const normalizedEvent = String(eventName || payloadEvent).toLowerCase();

      if (
        normalizedEvent === "sources" ||
        normalizedEvent === "source" ||
        normalizedEvent === "citations"
      ) {
        try {
          const parsedSources =
            typeof payload === "string" ? JSON.parse(payload) : payload;

          const sourceList = Array.isArray(parsedSources)
            ? parsedSources
            : parsedSources?.sources ||
              parsedSources?.citations ||
              parsedSources?.data ||
              [];

          streamedSources = Array.isArray(sourceList)
            ? sourceList.map(normalizeSource)
            : [];

          setMessages((previous) =>
            previous.map((msg) =>
              msg.id === assistantMessageId
                ? { ...msg, sources: streamedSources }
                : msg
            )
          );
        } catch (parseErr) {
          console.error("Failed to parse SSE sources event:", parseErr);
        }
        return;
      }

      if (
        normalizedEvent === "complete" ||
        normalizedEvent === "completed" ||
        normalizedEvent === "done" ||
        controlData === "[DONE]"
      ) {
        completed = true;
        return;
      }

      if (normalizedEvent === "error") {
        const errorMessage =
          typeof payload === "string"
            ? payload
            : payload?.message || payload?.error || controlData;
        throw new Error(errorMessage || "Server streaming error");
      }

      // Accept common token/delta response shapes from Spring Boot SSE APIs.
      if (typeof payload === "string") {
        // Named token events and default SSE message events both carry text.
        appendToken(payload);
        return;
      }

      if (payload && typeof payload === "object") {
        const tokenText =
          payload.token ??
          payload.content ??
          payload.delta ??
          payload.text ??
          payload.answer ??
          payload.output ??
          payload.message;

        if (typeof tokenText === "string") {
          appendToken(tokenText);
          return;
        }

        // Some APIs wrap the actual event in a "data" property.
        if (typeof payload.data === "string") {
          appendToken(payload.data);
        }
      }
    };

    try {
      while (true) {
        const { value, done } = await reader.read();

        if (done) {
          // Flush any bytes remaining in the TextDecoder.
          buffer += decoder.decode();
          break;
        }

        buffer += decoder.decode(value, { stream: true });

        // Normalize CRLF and standalone CR before splitting SSE events.
        buffer = buffer.replace(/\r\n/g, "\n").replace(/\r/g, "\n");

        // An SSE event ends with a blank line.
        const events = buffer.split("\n\n");
        buffer = events.pop() ?? "";

        for (const eventBlock of events) {
          processEvent(eventBlock);
        }
      }

      // Process the final event even if the server omitted its trailing blank line.
      if (buffer.trim()) {
        processEvent(buffer);
      }

      if (!completed) {
        // Some streaming endpoints close the response without a complete event.
        // If tokens were received, keep the response rather than discarding it.
        if (!receivedContent) {
          throw new Error("Stream ended without a completion event or response content");
        }
      }

      return streamedSources;
    } finally {
      reader.releaseLock();
    }
  };

  const handleSendMessage = async () => {
    const trimmedQuestion = question.trim();
    if (!trimmedQuestion || sending) return;

    setError("");
    let activeConversationId = selectedConversationId;

    if (!activeConversationId) {
      activeConversationId = await createNewConversation(
        buildConversationTitle(trimmedQuestion)
      );
      if (!activeConversationId) return;
    }

    const optimisticUserMessage: ChatMessage = {
      id: crypto.randomUUID(),
      role: "USER",
      content: trimmedQuestion,
      createdAt: new Date().toISOString(),
      sources: [],
    };

    const assistantMessageId = crypto.randomUUID();
    const optimisticAssistantMessage: ChatMessage = {
      id: assistantMessageId,
      role: "ASSISTANT",
      content: "",
      createdAt: new Date().toISOString(),
      sources: [],
    };

    setMessages((prev) => [
      ...prev,
      optimisticUserMessage,
      optimisticAssistantMessage,
    ]);
    setQuestion("");
    setSending(true);

    try {
      const streamedSources = await streamMessage(
        activeConversationId,
        trimmedQuestion,
        topK,
        assistantMessageId
      );

      const detail = await conversationService.getById(activeConversationId);
      if (Array.isArray(detail.messages)) {
        const synced = detail.messages.map(normalizeMessage);
        const lastIdx = synced.length - 1;

        if (
          lastIdx >= 0 &&
          synced[lastIdx].role === "ASSISTANT" &&
          synced[lastIdx].sources.length === 0 &&
          streamedSources.length > 0
        ) {
          synced[lastIdx] = {
            ...synced[lastIdx],
            sources: streamedSources,
          };
        }

        setMessages(synced);
      }

      await loadConversations(true);
    } catch (err: any) {
      setMessages((prev) =>
        prev.filter(
          (msg) =>
            msg.id !== optimisticUserMessage.id &&
            msg.id !== assistantMessageId
        )
      );
      setQuestion(trimmedQuestion);
      setError(extractErrorMessage(err, "Unable to generate an answer."));
    } finally {
      setSending(false);
    }
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      handleSendMessage();
    }
  };

  const filteredConversations = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return conversations;
    return conversations.filter((conv) =>
      conv.title.toLowerCase().includes(query)
    );
  }, [conversations, searchQuery]);

  const activeConversation = useMemo(
    () => conversations.find((c) => c.id === selectedConversationId) || null,
    [conversations, selectedConversationId]
  );

  const historySidebarContent = (
    <Box
      sx={{
        width: HISTORY_DRAWER_WIDTH,
        height: "100%",
        display: "flex",
        flexDirection: "column",
        bgcolor: "#ffffff",
      }}
    >
      <Box
        sx={{
          px: 1.5,
          py: 1.25,
          borderBottom: "1px solid #E2E8F0",
          bgcolor: "#F8FAFC",
          flexShrink: 0,
        }}
      >
        <Button
          fullWidth
          size="small"
          startIcon={<ArrowBackIcon fontSize="small" />}
          onClick={() => navigate("/dashboard")}
          sx={{
            justifyContent: "flex-start",
            textTransform: "none",
            fontWeight: 600,
            fontSize: 13,
            color: "#334155",
            borderRadius: 1.5,
            py: 0.75,
            px: 1.25,
            "&:hover": {
              bgcolor: "#E2E8F0",
              color: "#0F172A",
            },
          }}
        >
          Back to Workspace
        </Button>
      </Box>

      <Box sx={{ p: 2, flexShrink: 0 }}>
        <Stack direction="row" spacing={1} alignItems="center" mb={1.5}>
          <AutoAwesomeOutlinedIcon sx={{ color: "#2563EB", fontSize: 19 }} />
          <Typography fontSize={14.5} fontWeight={700} color="#0F172A">
            AI Conversations
          </Typography>
        </Stack>

        <Button
          fullWidth
          size="small"
          variant="contained"
          startIcon={<AddIcon fontSize="small" />}
          onClick={handleNewChat}
          disabled={sending}
          sx={{
            bgcolor: "#2563EB",
            borderRadius: 2,
            textTransform: "none",
            fontWeight: 600,
            fontSize: 13,
            py: 0.85,
            boxShadow: "none",
            "&:hover": { bgcolor: "#1D4ED8", boxShadow: "none" },
          }}
        >
          New Chat
        </Button>

        <TextField
          fullWidth
          size="small"
          placeholder="Search conversations..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          sx={{
            mt: 1.5,
            "& .MuiOutlinedInput-root": {
              borderRadius: 2,
              fontSize: 13,
              bgcolor: "#F8FAFC",
            },
          }}
          slotProps={{
            input: {
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon fontSize="small" color="action" />
                </InputAdornment>
              ),
            },
          }}
        />
      </Box>

      <Divider />

      <Typography
        variant="caption"
        fontWeight={700}
        color="#64748B"
        sx={{
          px: 2,
          pt: 1.5,
          pb: 0.5,
          letterSpacing: 0.6,
          fontSize: 10.5,
          flexShrink: 0,
        }}
      >
        HISTORY ({filteredConversations.length})
      </Typography>

      <Box sx={{ flex: 1, minHeight: 0, overflowY: "auto", px: 1.25, pb: 2 }}>
        {historyLoading ? (
          <Stack spacing={1} p={1}>
            {[1, 2, 3, 4].map((item) => (
              <Skeleton
                key={item}
                variant="rounded"
                height={44}
                sx={{ borderRadius: 2 }}
              />
            ))}
          </Stack>
        ) : filteredConversations.length === 0 ? (
          <Typography
            variant="body2"
            color="text.secondary"
            textAlign="center"
            p={3}
            fontSize={12.5}
          >
            {searchQuery
              ? "No matching conversations."
              : "No conversations yet."}
          </Typography>
        ) : (
          <List disablePadding>
            {filteredConversations.map((conversation) => {
              const isSelected = selectedConversationId === conversation.id;
              const dateLabel =
                conversation.updatedAt || conversation.createdAt;

              return (
                <ListItemButton
                  key={conversation.id}
                  selected={isSelected}
                  onClick={() => handleSelectConversation(conversation.id)}
                  sx={{
                    borderRadius: 2,
                    mb: 0.5,
                    py: 0.85,
                    px: 1.5,
                    "&.Mui-selected": {
                      bgcolor: "#EFF6FF",
                      color: "#1D4ED8",
                      "&:hover": { bgcolor: "#DBEAFE" },
                    },
                  }}
                >
                  <ListItemText
                    primary={conversation.title}
                    secondary={
                      dateLabel
                        ? new Date(dateLabel).toLocaleDateString()
                        : undefined
                    }
                    primaryTypographyProps={{
                      noWrap: true,
                      fontSize: 13,
                      fontWeight: isSelected ? 600 : 500,
                      color: isSelected ? "#1D4ED8" : "#0F172A",
                    }}
                    secondaryTypographyProps={{
                      fontSize: 11,
                      color: "text.secondary",
                    }}
                  />

                  <Tooltip title="Delete conversation">
                    <IconButton
                      size="small"
                      onClick={(event) =>
                        handleDeleteConversation(conversation.id, event)
                      }
                      sx={{
                        ml: 0.5,
                        color: "#94A3B8",
                        "&:hover": { color: "#DC2626" },
                      }}
                    >
                      <DeleteOutlineIcon sx={{ fontSize: 16 }} />
                    </IconButton>
                  </Tooltip>
                </ListItemButton>
              );
            })}
          </List>
        )}
      </Box>
    </Box>
  );

  return (
    <Box
      sx={{
        position: "fixed",
        inset: 0,
        display: "flex",
        width: "100vw",
        height: "100dvh",
        overflow: "hidden",
        bgcolor: "#F4F6FA",
      }}
    >
      {!isMobile && historyOpen && (
        <Box
          sx={{
            borderRight: "1px solid #E2E8F0",
            flexShrink: 0,
            height: "100%",
          }}
        >
          {historySidebarContent}
        </Box>
      )}

      {isMobile && (
        <Drawer
          open={historyOpen}
          onClose={() => setHistoryOpen(false)}
          ModalProps={{ keepMounted: true }}
        >
          {historySidebarContent}
        </Drawer>
      )}

      <Box
        sx={{
          flexGrow: 1,
          minWidth: 0,
          minHeight: 0,
          display: "flex",
          flexDirection: "column",
          height: "100%",
          overflow: "hidden",
        }}
      >
        <Box
          sx={{
            height: 64,
            px: { xs: 2, md: 3 },
            bgcolor: "#ffffff",
            borderBottom: "1px solid #E2E8F0",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexShrink: 0,
            zIndex: 2,
          }}
        >
          <Stack
            direction="row"
            alignItems="center"
            spacing={1.5}
            sx={{ minWidth: 0 }}
          >
            <Tooltip title="Toggle conversation history">
              <IconButton
                size="small"
                onClick={() => setHistoryOpen((prev) => !prev)}
                sx={{ border: "1px solid #E2E8F0", borderRadius: 2 }}
              >
                <MenuIcon fontSize="small" />
              </IconButton>
            </Tooltip>

            <Box sx={{ minWidth: 0 }}>
              <Typography fontWeight={700} color="#0F172A" fontSize={16} noWrap>
                {activeConversation
                  ? activeConversation.title
                  : "AI Knowledge Assistant"}
              </Typography>
              <Typography color="#64748B" fontSize={11.5} display="block">
                Grounded in your knowledge base &bull; Top-{topK} chunks
              </Typography>
            </Box>
          </Stack>

          <Stack direction="row" spacing={1} alignItems="center">
            <Tooltip title="Click to cycle retrieved document chunks (topK)">
              <Chip
                label={`Sources: Top ${topK}`}
                size="small"
                variant="outlined"
                onClick={() =>
                  setTopK((prev) => (prev === 5 ? 3 : prev === 3 ? 10 : 5))
                }
                sx={{
                  cursor: "pointer",
                  fontWeight: 600,
                  fontSize: 11.5,
                  borderColor: "#CBD5E1",
                  bgcolor: "#F8FAFC",
                }}
              />
            </Tooltip>
          </Stack>
        </Box>

        <Box
          ref={scrollContainerRef}
          sx={{
            flex: 1,
            minHeight: 0,
            overflowY: "auto",
            overflowX: "hidden",
            px: { xs: 2, md: 4 },
            pt: { xs: 3, md: 4 },
            pb: 3,
          }}
        >
          <Box
            sx={{
              maxWidth: 920,
              mx: "auto",
              minHeight: "100%",
              display: "flex",
              flexDirection: "column",
            }}
          >
            {conversationLoading ? (
              <Stack spacing={2.5} pt={1}>
                {[1, 2, 3].map((item) => (
                  <Skeleton
                    key={item}
                    variant="rounded"
                    height={88}
                    sx={{ borderRadius: 3 }}
                  />
                ))}
              </Stack>
            ) : messages.length === 0 ? (
              <Stack
                alignItems="center"
                justifyContent="center"
                sx={{ flex: 1, textAlign: "center", px: 2, py: 4 }}
                spacing={2}
              >
                <Avatar
                  sx={{
                    width: 58,
                    height: 58,
                    bgcolor: "#EFF6FF",
                    color: "#2563EB",
                  }}
                >
                  <SmartToyOutlinedIcon fontSize="large" />
                </Avatar>

                <Typography variant="h6" fontWeight={700} color="#0F172A">
                  Ask your knowledge base
                </Typography>

                <Typography variant="body2" color="#64748B" maxWidth={460}>
                  Start a conversation to query your uploaded documents with
                  source-grounded AI answers.
                </Typography>

                <Stack
                  direction={{ xs: "column", sm: "row" }}
                  spacing={1}
                  pt={1}
                  flexWrap="wrap"
                  justifyContent="center"
                >
                  {[
                    "Summarize key policies in my documents",
                    "List main troubleshooting steps",
                  ].map((samplePrompt) => (
                    <Chip
                      key={samplePrompt}
                      label={samplePrompt}
                      variant="outlined"
                      clickable
                      onClick={() => setQuestion(samplePrompt)}
                      sx={{
                        bgcolor: "#ffffff",
                        borderColor: "#CBD5E1",
                        fontWeight: 500,
                        "&:hover": {
                          borderColor: "#2563EB",
                          bgcolor: "#EFF6FF",
                        },
                      }}
                    />
                  ))}
                </Stack>
              </Stack>
            ) : (
              <Stack spacing={2.75} sx={{ pt: 1, pb: 2 }}>
                {messages
                  .filter(
                    (message) =>
                      !(
                        sending &&
                        message.role === "ASSISTANT" &&
                        !message.content.trim()
                      )
                  )
                  .map((message) => (
                    <MessageBubble
                      key={message.id}
                      message={message}
                      onOpenDocument={(docId) => navigate(`/documents/${docId}`)}
                    />
                  ))}

                {sending &&
                  !messages[messages.length - 1]?.content?.trim() && (
                    <Box
                      sx={{
                        display: "flex",
                        width: "100%",
                        justifyContent: "flex-start",
                      }}
                    >
                      <Stack direction="row" spacing={1.5} alignItems="center">
                        <Avatar
                          sx={{
                            width: 34,
                            height: 34,
                            bgcolor: "#2563EB",
                            color: "#ffffff",
                          }}
                        >
                          <SmartToyOutlinedIcon fontSize="small" />
                        </Avatar>
                        <Paper
                          elevation={0}
                          sx={{
                            px: 2.25,
                            py: 1.35,
                            borderRadius: "4px 18px 18px 18px",
                            border: "1px solid #E2E8F0",
                            bgcolor: "#ffffff",
                            display: "flex",
                            alignItems: "center",
                            gap: 1.25,
                            boxShadow: "0 1px 3px rgba(15, 23, 42, 0.04)",
                          }}
                        >
                          <CircularProgress size={16} />
                          <Typography fontSize={13} color="#64748B">
                            Searching documents and generating an answer...
                          </Typography>
                        </Paper>
                      </Stack>
                    </Box>
                  )}
              </Stack>
            )}
          </Box>
        </Box>

        <Box
          sx={{
            px: { xs: 2, md: 4 },
            pt: 1.5,
            pb: 2.25,
            bgcolor: "#F4F6FA",
            borderTop: "1px solid #E2E8F0",
            flexShrink: 0,
            zIndex: 2,
          }}
        >
          <Box maxWidth={920} mx="auto">
            {error && (
              <Alert
                severity="error"
                sx={{ mb: 1.5, borderRadius: 2 }}
                onClose={() => setError("")}
              >
                {error}
              </Alert>
            )}

            <Paper
              elevation={0}
              sx={{
                px: 2,
                py: 1.15,
                borderRadius: 4,
                border: "1.5px solid #CBD5E1",
                bgcolor: "#ffffff",
                boxShadow: "0 4px 16px rgba(15, 23, 42, 0.06)",
                transition: "border-color 0.15s ease, box-shadow 0.15s ease",
                "&:focus-within": {
                  borderColor: "#2563EB",
                  boxShadow:
                    "0 0 0 3px rgba(37, 99, 235, 0.14), 0 6px 20px rgba(15, 23, 42, 0.08)",
                },
              }}
            >
              <Stack direction="row" spacing={1.5} alignItems="flex-end">
                <TextField
                  fullWidth
                  multiline
                  minRows={1}
                  maxRows={5}
                  placeholder="Ask a question about your documents..."
                  value={question}
                  onChange={(event) => setQuestion(event.target.value)}
                  onKeyDown={handleKeyDown}
                  disabled={sending || conversationLoading}
                  variant="standard"
                  slotProps={{
                    input: {
                      disableUnderline: true,
                      sx: {
                        fontSize: 14,
                        lineHeight: 1.55,
                        py: 0.6,
                        color: "#0F172A",
                      },
                    },
                  }}
                />

                <Tooltip title="Send message (Enter)">
                  <span>
                    <Button
                      variant="contained"
                      onClick={handleSendMessage}
                      disabled={
                        sending || conversationLoading || !question.trim()
                      }
                      endIcon={<SendIcon sx={{ fontSize: 16 }} />}
                      sx={{
                        borderRadius: 2.5,
                        px: 2.25,
                        py: 0.85,
                        minWidth: "auto",
                        textTransform: "none",
                        fontWeight: 600,
                        fontSize: 13,
                        bgcolor: "#2563EB",
                        boxShadow: "none",
                        flexShrink: 0,
                        "&:hover": {
                          bgcolor: "#1D4ED8",
                          boxShadow: "none",
                        },
                        "&.Mui-disabled": {
                          bgcolor: "#E2E8F0",
                          color: "#94A3B8",
                        },
                      }}
                    >
                      Send
                    </Button>
                  </span>
                </Tooltip>
              </Stack>
            </Paper>

            <Stack
              direction="row"
              justifyContent="space-between"
              alignItems="center"
              sx={{ px: 1, mt: 0.85 }}
            >
              <Typography variant="caption" color="#64748B" fontSize={11}>
                Press <strong>Enter</strong> to send &bull;{" "}
                <strong>Shift + Enter</strong> for a new line.
              </Typography>
              <Typography variant="caption" color="#94A3B8" fontSize={11}>
                Verify critical details against cited source documents
              </Typography>
            </Stack>
          </Box>
        </Box>
      </Box>
    </Box>
  );
}
