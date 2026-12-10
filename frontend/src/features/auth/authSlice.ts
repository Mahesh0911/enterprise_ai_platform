
import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import api from "../../services/api";
import type {
  AuthState,
  LoginRequest,
  RegisterRequest,
  AuthResponse,
  UserProfile,
} from "./authTypes";

const initialState: AuthState = {
                      user: null,
                      isAuthenticated: false,
                      loading: Boolean(sessionStorage.getItem("accessToken")),
                      error: null,
                    };

function getErrorMessage(error: any): string {
  return error.response?.data?.message ||
    error.response?.data?.error ||
    "Something went wrong";
}

export const registerUser = createAsyncThunk(
  "auth/register",
  async (data: RegisterRequest, { rejectWithValue }) => {
    try {
      const response = await api.post(
        "/auth/register",
        data
      );
      return response.data;
    } catch (error) {
      return rejectWithValue(getErrorMessage(error));
    }
  }
);

export const loginUser = createAsyncThunk(
  "auth/login",
  async (data: LoginRequest, { rejectWithValue }) => {
    try {
      const response = await api.post<AuthResponse>(
        "/auth/login",
        data
      );

      const token = response.data.accessToken;

      sessionStorage.setItem("accessToken", token);

      try {
        const profile = await api.get<UserProfile>("/users/me");

        return profile.data;
      } catch (error) {
        sessionStorage.removeItem("accessToken");
        throw error;
      }
    } catch (error) {
      return rejectWithValue(getErrorMessage(error));
    }
  }
);

export const loadCurrentUser = createAsyncThunk(
  "auth/loadCurrentUser",
  async (_, { rejectWithValue }) => {
    try {
      const response = await api.get<UserProfile>("/users/me");
      return response.data;
    } catch (error) {
      sessionStorage.removeItem("accessToken");
      return rejectWithValue(getErrorMessage(error));
    }
  }
);

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    logout: (state) => {
      sessionStorage.removeItem("accessToken");
      state.user = null;
      state.isAuthenticated = false;
      state.error = null;
      state.loading = false;
    },
    clearError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(loginUser.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(loginUser.fulfilled, (state, action) => {
        state.loading = false;
        state.user = action.payload;
        state.isAuthenticated = true;
      })
      .addCase(loginUser.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
        state.isAuthenticated = false;
      })
      .addCase(registerUser.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(registerUser.fulfilled, (state) => {
        state.loading = false;
      })
      .addCase(registerUser.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })
      .addCase(loadCurrentUser.pending, (state) => {
        state.loading = true;
      })
      .addCase(loadCurrentUser.fulfilled, (state, action) => {
        state.loading = false;
        state.user = action.payload;
        state.isAuthenticated = true;
      })
      .addCase(loadCurrentUser.rejected, (state) => {
        state.loading = false;
        state.user = null;
        state.isAuthenticated = false;
      });
  },
});

export const { logout, clearError } = authSlice.actions;

export default authSlice.reducer;
