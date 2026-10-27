# Attachments — Mobile Design Spec

## 1. Purpose
The Attachments feature provides universal file, document, inspection photo, and PDF schematic management across all CMMS entities (Work Orders, Assets, Inventory Parts, and Work Requests). On mobile, it enables field technicians to snap before/after repair photos directly from device cameras, attach PDF equipment manuals, inspect full-screen high-res engineering diagrams, and download files for offline field access.

## 2. Users & permissions
- **View & Download Attachments:** `owner`, `admin`, `manager`, `technician`, `requester`, `viewer` (any role with view access to the parent entity).
- **Upload Photos & Documents:** `owner`, `admin`, `manager`, `technician`, `requester` (requesters can attach breakdown photos when submitting requests; technicians attach completion proof).
- **Delete Attachments:** `owner`, `admin`, `manager`, or the original uploader (`uploadedBy.id === currentUser.id`).

## 3. Web reference
- **Web routes:** Embedded within `/work-orders/[id]`, `/assets`, `/parts`, `/requests`.
- **Key web components/files:**
  - `src/features/attachments/hooks/useAttachments.ts`
  - `src/lib/api/generated/attachments/attachments.ts`

## 4. Section & theme
- **Section:** Shared cross-section utility. Adopts the section color of its parent host:
  - Work Order attachments → `--section-work-*`
  - Asset attachments → `--section-equipment-*`
  - Parts attachments → `--section-supply-*`
- **Semantic tokens:** Strictly semantic tokens (`bg-background`, `bg-card`, `text-foreground`, `text-muted-foreground`, `border-border`, `bg-primary`, `text-danger`).

## 5. Screens

### 5.1 Attachment Gallery & Document List Screen (route: `/attachments/gallery`)
- **Maps to web:** Entity attachment drawer & gallery view
- **Layout:**
  - Header: Back button, Title ("Attachments"), File count pill, "+ Add" icon button
  - Segment Filter: `All` | `Photos` | `Documents & PDFs`
  - Content Layout:
    - 3-column photo grid for images (thumbnail preview, tap to expand)
    - Vertical card list for documents & PDFs (File icon, File name, Size in MB, Uploaded by, Date, Download icon)
- **Components:**
  | Mobile component | Based on web component | Props | NativeWind classes |
  |---|---|---|---|
  | `ImageThumbnailGrid` | Gallery grid | `images: Attachment[]`, `onPressPhoto` | `flex-row flex-wrap gap-2 p-3` |
  | `DocumentFileRow` | File row | `item: Attachment`, `onPressDownload`, `onDelete` | `flex-row items-center justify-between p-3 bg-card border-b border-border` |
  | `FileTypeIcon` | Document icon | `mimeType: string` | `h-8 w-8 rounded bg-muted items-center justify-center` |
- **Data shown / fields:**
  | Field | Type | Format | Source API field |
  |---|---|---|---|
  | File Name | string | Truncated string | `fileName` |
  | File Size | number | Formatted `#.## MB` or `### KB` | `fileSizeBytes` |
  | File Type | string | MIME extension (`image/jpeg`, `application/pdf`) | `fileType` |
  | Uploaded By | object | User full name | `uploadedBy.firstName` + `lastName` |
  | Upload Date | ISO date | Relative `MM/DD/YYYY` | `createdAt` |
- **Form fields:** None directly on screen.
- **Actions:**
  - Tap Image Thumbnail: opens Full-Screen Image Lightbox with pinch-to-zoom
  - Tap Document Row: fetches presigned download URL and opens native iOS/Android document viewer
  - Swipe Left on Document: reveals red "Delete" action button (if authorized)
  - Tap "+ Add": opens Photo/Document Picker bottom sheet
- **States:** Loading shimmer, empty state ("No photos or documents attached yet"), download in-progress progress bar.
- **Navigation:** Deep-linked from Work Order Detail or Asset Profile; back returns to caller.

---

### 5.2 Full-Screen Photo Lightbox (route: `/attachments/lightbox`)
- **Maps to web:** Expanded modal photo viewer
- **Layout:**
  - Black background immersive full-screen view
  - Top bar: Close button (X), Share button, Delete button (if authorized)
  - Center: High-resolution zoomable image (`react-native-image-zoom-viewer` or Reanimated gesture handler)
  - Bottom bar: Caption, uploader name, timestamp
- **Actions:** Pinch to zoom, double tap to zoom, swipe down to dismiss.

---

### 5.3 Photo Capture & Upload BottomSheet (route: `/attachments/upload-sheet`)
- **Maps to web:** 3-step presigned upload workflow (`useAttachments.ts:59-95`)
- **Layout:**
  - Drag handle & Title: "Add Attachment"
  - Option 1: "Take Photo with Camera" (Camera icon, launches `expo-image-picker` with camera)
  - Option 2: "Choose from Photo Library" (Gallery icon, multi-select support)
  - Option 3: "Upload Document / PDF" (FileText icon, launches `expo-document-picker`)
  - Upload Progress overlay: circular progress spinner, percentage indicator, Cancel button
- **Actions:**
  - Select file -> executes 3-step presigned upload:
    1. `POST /api/v1/attachments/presigned-url`
    2. Direct PUT to S3 / object storage
    3. `POST /api/v1/attachments/confirm`
- **States:** Idle, picking file, uploading (progress bar 0–100%), upload successful toast.

## 6. Mobile-native opportunities
- **Camera Integration:** Direct native camera launch for real-time field failure photographs (`expo-image-picker`).
- **Image Compression:** Automatic client-side image compression (`expo-image-manipulator`) before S3 PUT to reduce cellular data usage on site.
- **Native Document Sharing:** Save/share PDFs directly via native OS Share sheet (`expo-sharing`).
- **Haptics:** Haptic confirmation upon completed upload.

## 7. Offline & sync
- **Offline Reading:** Previously viewed photos and cached manuals remain accessible via file system cache (`expo-file-system`).
- **Offline Uploads:** Photos captured offline are stored in local app storage and queued for background upload once network connectivity is restored (`NetInfo`).
- **Conflict Rule:** Server-wins.

## 8. Accessibility
- All image thumbnails have `accessibilityRole="image"` and descriptive alt labels.
- Minimum 44×44 pt touch targets on all buttons and lightbox dismiss controls.
- VoiceOver / TalkBack announcements for upload progress and completion status.

## 9. Open questions
- `UNKNOWN — needs confirmation`: What is the maximum allowed file upload size (code comment mentions 50MB for multipart, does S3 presigned enforce the same limit)?
- `UNKNOWN — needs confirmation`: Does the backend generate thumbnail variants for uploaded images, or must the mobile app download the full image and resize on device?
