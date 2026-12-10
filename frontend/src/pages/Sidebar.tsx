import { useLocation, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import {
  Avatar,
  Box,
  Button,
  Divider,
  Stack,
  Typography,
} from "@mui/material";
import StorageOutlinedIcon from "@mui/icons-material/StorageOutlined";
import DashboardOutlinedIcon from "@mui/icons-material/DashboardOutlined";
import FolderOpenOutlinedIcon from "@mui/icons-material/FolderOpenOutlined";
import LogoutOutlinedIcon from "@mui/icons-material/LogoutOutlined";
import SmartToyOutlinedIcon from "@mui/icons-material/SmartToyOutlined";

import type { AppDispatch, RootState } from "../app/store";
import { logout } from "../features/auth/authSlice";

const NAV_ITEMS = [
  {
    label: "Dashboard",
    path: "/dashboard",
    icon: <DashboardOutlinedIcon />,
  },
  {
    label: "Knowledge Management",
    path: "/documents",
    icon: <FolderOpenOutlinedIcon />,
  },
  {
      label: "AI Assistant",
      path: "/chat",
      icon: <SmartToyOutlinedIcon />,
    },
];

export default function Sidebar() {
  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useDispatch<AppDispatch>();

  const user = useSelector((state: RootState) => state.auth?.user);

  const handleLogout = () => {
    dispatch(logout());
    sessionStorage.removeItem("accessToken");
    navigate("/login", { replace: true });
  };

  return (
     <Box
          component="aside"
          sx={{
            width: 290, // Keeps the exact original 250px inner width + 40px padding
            minWidth: 290,
            maxWidth: 290,
            flexShrink: 0,
            bgcolor: "#111827",
            color: "#ffffff",
            p: 2.5,
            boxSizing: "border-box",
            display: { xs: "none", md: "flex" },
            flexDirection: "column",
            position: "sticky",
            top: 0,
            height: "100vh",
            overflow: "hidden",
          }}
        >
      {/* Brand Header */}
      <Stack direction="row" alignItems="center" spacing={1.5} sx={{ mb: 4 }}>
        <Avatar
          variant="rounded"
          sx={{
            bgcolor: "#2563eb",
            width: 38,
            height: 38,
            borderRadius: 2,
          }}
        >
          <StorageOutlinedIcon />
        </Avatar>

        <Box>
          <Typography fontWeight={700} fontSize={16}>
            Enterprise AI
          </Typography>
          <Typography fontSize={11} color="#9ca3af">
            Knowledge Platform
          </Typography>
        </Box>
      </Stack>

      {/* Navigation */}
      <Typography
        fontSize={10}
        fontWeight={700}
        color="#6b7280"
        sx={{ mb: 1.5, letterSpacing: 1.2 }}
      >
        WORKSPACE
      </Typography>

      <Box sx={{ flexGrow: 1, overflowY: "auto" }}>
        {NAV_ITEMS.map((item) => {
          const isActive =
            location.pathname === item.path ||
            location.pathname.startsWith(`${item.path}/`);

          return (
            <Button
              key={item.path}
              startIcon={item.icon}
              fullWidth
              onClick={() => navigate(item.path)}
              sx={{
                justifyContent: "flex-start",
                color: isActive ? "#ffffff" : "#9ca3af",
                bgcolor: isActive ? "#263449" : "transparent",
                px: 2,
                py: 1.3,
                borderRadius: 2,
                textTransform: "none",
                mb: 1,
                "&:hover": {
                  bgcolor: "#263449",
                  color: "#ffffff",
                },
              }}
            >
              {item.label}
            </Button>
          );
        })}
      </Box>

      {/* Pinned User & Logout Footer */}
      <Box sx={{ pt: 1.5 }}>
        <Divider sx={{ borderColor: "#374151", mb: 2 }} />

        <Stack direction="row" spacing={1.5} alignItems="center" sx={{ mb: 1.5 }}>
          <Avatar sx={{ bgcolor: "#374151", width: 36, height: 36, fontSize: 14 }}>
            {user?.name?.[0]?.toUpperCase() || user?.email?.[0]?.toUpperCase() || "U"}
          </Avatar>
          <Box sx={{ minWidth: 0 }}>
            <Typography variant="body2" fontWeight={600} noWrap>
              {user?.name || "Workspace User"}
            </Typography>
            <Typography variant="caption" color="#9CA3AF" noWrap display="block">
              {user?.email || "Knowledge Admin"}
            </Typography>
          </Box>
        </Stack>

        <Button
          fullWidth
          startIcon={<LogoutOutlinedIcon />}
          onClick={handleLogout}
          sx={{
            justifyContent: "flex-start",
            color: "#F87171",
            px: 2,
            py: 1.1,
            borderRadius: 2,
            textTransform: "none",
            "&:hover": {
              bgcolor: "rgba(239, 68, 68, 0.12)",
              color: "#FCA5A5",
            },
          }}
        >
          Logout
        </Button>
      </Box>
    </Box>
  );
}
