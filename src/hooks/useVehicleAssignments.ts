import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useCompany } from "@/hooks/useCompany";
import { addAssignment, listAssignments, updateAssignment } from "@/services/vehicleAssignments";
import type { VehicleAssignment } from "@/domain/vehicles/assignments";

const KEY = ["vehicle-assignments"] as const;

export function useVehicleAssignments() {
  const { activeCompanyId } = useCompany();
  return useQuery({
    queryKey: [...KEY, activeCompanyId],
    queryFn: () => listAssignments(supabase, activeCompanyId!),
    enabled: !!activeCompanyId,
  });
}

export function useAddAssignment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (row: Record<string, unknown>) => addAssignment(supabase, row),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}

export function useUpdateAssignment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: Parameters<typeof updateAssignment>[2] }) => updateAssignment(supabase, id, patch),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}

export type { VehicleAssignment };
