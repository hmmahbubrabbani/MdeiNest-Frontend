// Inline SVG fallbacks for missing photos. The previous i.ibb.co placeholder
// URLs return 404, which rendered broken-image icons on every card.

// Doctor silhouette (teal) — sized for portrait/square doctor photos
export const DOCTOR_PLACEHOLDER =
  "data:image/svg+xml,%3Csvg%20xmlns='http://www.w3.org/2000/svg'%20viewBox='0%200%2096%2096'%20preserveAspectRatio='xMidYMid%20slice'%3E%3Crect%20width='96'%20height='96'%20fill='%23dcefea'/%3E%3Ccircle%20cx='48'%20cy='36'%20r='16'%20fill='%233f9e8f'/%3E%3Cellipse%20cx='48'%20cy='86'%20rx='30'%20ry='25'%20fill='%233f9e8f'/%3E%3C/svg%3E";

// Generic user avatar (teal) — used for the signed-in user's profile photo
export const AVATAR_PLACEHOLDER =
  "data:image/svg+xml,%3Csvg%20xmlns='http://www.w3.org/2000/svg'%20viewBox='0%200%2096%2096'%3E%3Crect%20width='96'%20height='96'%20fill='%23e6f2ef'/%3E%3Ccircle%20cx='48'%20cy='36'%20r='16'%20fill='%235eaea1'/%3E%3Cellipse%20cx='48'%20cy='86'%20rx='30'%20ry='25'%20fill='%235eaea1'/%3E%3C/svg%3E";
