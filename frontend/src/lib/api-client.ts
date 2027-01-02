import axios, { AxiosError, AxiosInstance } from "axios";

export type RequestMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

export interface FetchError extends Error {
  status?: number;
  data?: unknown;
}

const apiClient: AxiosInstance = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000",
  withCredentials: true,
});

const request = async <T>(
  method: RequestMethod,
  url: string,
  body?: unknown,
  headers: Record<string, string> = {},
  full = false,
): Promise<T> => {
  const config = {
    method: method.toLowerCase(),
    url,
    headers: {
      "Content-Type": "application/json",
      ...headers,
    },
    data: body,
  };

  try {
    const res = await apiClient(config);
    return full ? res.data : res.data.data;
  } catch (err) {
    const axiosError = err as AxiosError;
    const error: FetchError = new Error();

    if (axiosError.response) {
      error.status = axiosError.response.status;
      error.data = axiosError.response.data;
      const msg = (axiosError.response.data as { message?: string | string[] })
        ?.message;
      error.message = Array.isArray(msg)
        ? msg.join(" ")
        : msg || "Request failed";
    } else {
      error.message = "Network error or server not reachable";
    }

    throw error;
  }
};

const uploadFile = async <T>(
  url: string,
  formData: FormData,
  headers: Record<string, string> = {},
): Promise<T> => {
  const config = {
    method: "post",
    url,
    headers: {
      ...headers,
    },
    data: formData,
  };

  try {
    const res = await apiClient(config);
    return res.data;
  } catch (err) {
    const axiosError = err as AxiosError;
    const error: FetchError = new Error();

    if (axiosError.response) {
      error.status = axiosError.response.status;
      error.data = axiosError.response.data;
      error.message =
        (axiosError.response.data as { message?: string })?.message ||
        "Upload failed";
    } else {
      error.message = "Network error or server not reachable";
    }

    throw error;
  }
};

const downloadFile = async (
  url: string,
  headers: Record<string, string> = {},
): Promise<Blob> => {
  const config = {
    method: "get",
    url,
    headers: {
      ...headers,
    },
    responseType: "blob" as const,
  };

  try {
    const res = await apiClient(config);
    return res.data;
  } catch (err) {
    const axiosError = err as AxiosError;
    const error: FetchError = new Error();

    if (axiosError.response) {
      error.status = axiosError.response.status;
      error.data = axiosError.response.data;
      error.message = "Download failed";
    } else {
      error.message = "Network error or server not reachable";
    }

    throw error;
  }
};

const postDownloadFile = async (
  url: string,
  body: unknown = {},
  headers: Record<string, string> = {},
): Promise<Blob> => {
  const config = {
    method: "post",
    url,
    headers: {
      "Content-Type": "application/json",
      ...headers,
    },
    data: body,
    responseType: "blob" as const,
  };

  try {
    const res = await apiClient(config);
    return res.data;
  } catch (err) {
    const axiosError = err as AxiosError;
    const error: FetchError = new Error();

    if (axiosError.response) {
      error.status = axiosError.response.status;
      error.data = axiosError.response.data;
      error.message = "Download failed";
    } else {
      error.message = "Network error or server not reachable";
    }

    throw error;
  }
};

export type Paged<T> = {
  data: T[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNext: boolean;
    hasPrevious: boolean;
  };
};
function page<T>(url: string) {
  return request<Paged<T>>("GET", url, undefined, {}, true);
}
async function options<T>(url: string) {
  const rows: T[] = [];
  for (let n = 1; ; n++) {
    const result = await page<T>(
      url + (url.includes("?") ? "&" : "?") + "limit=100&page=" + n,
    );
    rows.push(...result.data);
    if (!result.meta.hasNext) return rows;
  }
}
export const fetchWrapper = {
  page,
  options,
  get: <T>(url: string, headers?: Record<string, string>) =>
    request<T>("GET", url, undefined, headers),
  post: <T>(url: string, body: unknown, headers?: Record<string, string>) =>
    request<T>("POST", url, body, headers),
  put: <T>(url: string, body: unknown, headers?: Record<string, string>) =>
    request<T>("PUT", url, body, headers),
  patch: <T>(url: string, body: unknown, headers?: Record<string, string>) =>
    request<T>("PATCH", url, body, headers),
  delete: <T>(url: string, headers?: Record<string, string>) =>
    request<T>("DELETE", url, undefined, headers),
  upload: <T>(
    url: string,
    formData: FormData,
    headers?: Record<string, string>,
  ) => uploadFile<T>(url, formData, headers),
  download: (url: string, headers?: Record<string, string>) =>
    downloadFile(url, headers),
  postDownload: (
    url: string,
    body?: unknown,
    headers?: Record<string, string>,
  ) => postDownloadFile(url, body, headers),
};
