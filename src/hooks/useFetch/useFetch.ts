import { useCallback } from "react";
import { AxiosRequestConfig, AxiosResponse, isAxiosError } from "axios";
import axios from "@/app/Axios";
import { IApiResponse } from "./useFetch.types";
import { useAuth, useConfig } from "..";

const useFetch = () => {
  const { config } = useConfig();
  const { auth, clearAuth } = useAuth();
  const request = useCallback(async <T>(params: AxiosRequestConfig) => {
    let axiosResponse: AxiosResponse<IApiResponse<T>>;
    try {
      const writes = !["GET", "HEAD", "OPTIONS"].includes((params.method || "GET").toUpperCase());
      axiosResponse = await axios.request({
        ...params,
        baseURL: config?.apiURL,
        withCredentials: true,
        headers: {
          ...params.headers,
          ...(writes && auth ? { "X-CSRF-Token": auth.csrf_token } : {}),
        },
      });
      return {
        content: axiosResponse?.data as T,
        statusCode: axiosResponse?.status,
      };
    } catch (error) {
      const response = isAxiosError(error) ? error.response : undefined;
      if (response?.status === 401) clearAuth();
      return Promise.reject({
        message: response?.data || "error",
        statusCode: response?.status,
      });
    }
  }, [config?.apiURL, auth, clearAuth]);

  return { request };
};

export default useFetch;
