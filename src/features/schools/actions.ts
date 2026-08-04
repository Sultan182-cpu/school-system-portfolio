"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { isPreviewMode } from "@/lib/env";

const changeSchoolSchema = z.object({
  schoolId: z.uuid(),
});

export async function setActiveSchoolAction(formData: FormData) {
  if (isPreviewMode()) {
    return;
  }

  const parsed = changeSchoolSchema.safeParse({
    schoolId: formData.get("schoolId"),
  });
  if (!parsed.success) {
    return;
  }

  const supabase = await createClient();
  const claims = await supabase.auth.getClaims();
  if (!claims.data?.claims?.sub) {
    return;
  }

  const { error } = await supabase.rpc("set_active_school", {
    target_school_id: parsed.data.schoolId,
  });
  if (!error) {
    revalidatePath("/", "layout");
  }
}
