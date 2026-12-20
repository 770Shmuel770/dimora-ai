# DIMORA AI — ZeroGPU backend preparation

Status: **prepared for implementation; not deployed and not connected to the live site**.

## Why this is a staging plan
- The Hugging Face account was created on 2026-12-09. Free ZeroGPU hosting requires a verified email and an account older than 30 days; the earliest age threshold is approximately 2027-01-08, assuming the account remains in good standing.
- A free personal account can host up to two ZeroGPU Spaces. ZeroGPU is Gradio-only.
- The current Hugging Face connector refused creation of a Gradio Space with HTTP 402 (billing/payment method or PRO required). No payment method was added and no paid compute was started.
- A free **static** Space named `770Shmuel770/dimora-stable-fast-3d` was created as a staging repository. It is not a running Gradio app and does not generate models.

## ZeroGPU limits to plan around
Hugging Face currently documents daily quotas of 2 minutes for unauthenticated users and 5 minutes for free accounts. These are not unlimited production capacity. We must verify how quota is applied to calls made through DIMORA before enabling the feature. Do not add prepaid credits or enable paid hardware.

## Required backend flow
1. Receive the uploaded image, the Supabase access token, and the existing `generation_events.id`.
2. Validate the access token with Supabase Auth and derive the user ID from the verified response.
3. Verify that the generation event belongs to that user and is still `processing`.
4. Run Stable Fast 3D only inside a ZeroGPU-decorated Gradio function.
5. Return a GLB file. Never send the Supabase service-role key or Hugging Face token to the browser.
6. Keep the existing monthly model-creation limit separate from editing credits. The backend must not deduct editing credits.
7. Reject requests when the event reservation is invalid or the model service is unavailable.

## Important licensing check
The Stable Fast 3D Space's included license is the Stability AI Community License. It requires attribution when distributing or making available the model or a derivative, and commercial-purpose hosted services/API use may require registration with Stability AI. DIMORA has discussed paid features, so a parent/guardian should review the license and intended use before the model is launched or offered as a paid service. Do not treat a free GPU as a free model license.

## Next implementation steps
- Verify the HF account email and wait until the 30-day account-age requirement is met.
- Confirm ZeroGPU creation eligibility without adding a payment method or credits.
- Confirm the model's license is suitable for the planned DIMORA use.
- Implement and test the authenticated Gradio API in this staging repository.
- Only then switch the Space from static staging to Gradio/ZeroGPU and connect the frontend.
