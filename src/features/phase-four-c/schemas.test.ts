import { describe, expect, it } from "vitest";
import { assetSchema, inventorySchema, maintenanceSchema } from "./schemas";
describe("phase 4C schemas",()=>{
 it("rejects protected and unsafe asset input",()=>expect(assetSchema.safeParse({category_id:"x",asset_number:"a",name:"<b>",condition:"good",criticality:"medium",current_location_id:""}).success).toBe(false));
 it("requires the selected inventory scope",()=>expect(inventorySchema.safeParse({title:"جرد عام",scope:"location",location_id:"",category_id:"",assigned_to:"d9100000-0000-4000-8000-000000000001",scheduled_for:"2026-08-01",notes:""}).success).toBe(false));
 it("requires an asset or location",()=>expect(maintenanceSchema.safeParse({title:"بلاغ صيانة",description:"وصف صالح للبلاغ",request_type:"corrective",priority:"medium",visibility:"standard",asset_id:"",location_id:"",safety_finding_id:""}).success).toBe(false));
});
