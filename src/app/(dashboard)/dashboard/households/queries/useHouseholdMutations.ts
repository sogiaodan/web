"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiFetch } from "@/lib/api-client";

export function useDeleteHousehold(id: string) {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async () => {
      return apiFetch(`/api/v1/households/${id}`, {
        method: "DELETE",
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["households"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard_summary"] });
    },
  });
}

export function useCreateHousehold() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (payload: Record<string, unknown>) => {
      return apiFetch<{ id: string }>(`/api/v1/households`, {
        method: "POST",
        body: JSON.stringify(payload),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["households"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard_summary"] });
    },
  });
}

export function useAddMemberToHousehold(id: string) {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (payload: Record<string, unknown>) => {
      // linked_only: the person kept their own household (a married child shown as split off).
      return apiFetch<{ id: string; linked_only?: boolean }>(`/api/v1/households/${id}/members`, {
        method: "POST",
        body: JSON.stringify(payload),
      });
    },
    onSuccess: () => {
      // Linking changes people's parents and origin too.
      queryClient.invalidateQueries({ queryKey: ["parishioners"] });
      queryClient.invalidateQueries({ queryKey: ["households"] });
      queryClient.invalidateQueries({ queryKey: ["households", id] });
      queryClient.invalidateQueries({ queryKey: ["parishioners"] });
    },
  });
}

export function useSplitHousehold(id: string) {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (payload: Record<string, unknown>) => {
      return apiFetch<{ id: string }>(`/api/v1/households/${id}/split`, {
        method: "POST",
        body: JSON.stringify(payload),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["parishioners"] });
      queryClient.invalidateQueries({ queryKey: ["households"] });
      queryClient.invalidateQueries({ queryKey: ["households", id] });
      queryClient.invalidateQueries({ queryKey: ["parishioners"] });
    },
  });
}

export function useUpdateHousehold(id: string) {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (payload: Record<string, unknown>) => {
      return apiFetch<{ id: string }>(`/api/v1/households/${id}`, {
        method: "PATCH",
        body: JSON.stringify(payload),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["households"] });
      queryClient.invalidateQueries({ queryKey: ["households", id] });
      queryClient.invalidateQueries({ queryKey: ["parishioners"] });
    },
  });
}
