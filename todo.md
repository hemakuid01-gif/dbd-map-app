# DBD Map App - Development TODO

## Phase 1: Database Schema & Data Model
- [x] Design database schema for DBD cases (location, cases count, deaths, severity, date)
- [x] Create Indonesian provinces and regencies reference tables
- [x] Define data types and relationships (case data, locations, users)
- [x] Generate and apply Drizzle migrations

## Phase 2: Backend Implementation
- [x] Create tRPC procedures for case data CRUD (create, read, update, delete)
- [x] Implement database query helpers in server/db.ts
- [x] Add admin-only procedures for data management
- [x] Add public procedures for map data retrieval
- [ ] Implement filtering and search logic (by province, date range, severity)
- [ ] Add data export functionality (CSV/Excel)
- [ ] Write vitest tests for backend procedures

## Phase 3: UI Layout & Design
- [x] Design elegant color palette and typography system
- [x] Create DashboardLayout for admin panel
- [x] Create public map view layout
- [x] Implement navigation structure (admin vs public views)
- [x] Set up Tailwind CSS theme and global styles
- [ ] Create reusable UI components (cards, buttons, modals)

## Phase 4: Google Maps Integration
- [x] Integrate Google Maps component (basic structure)
- [x] Add case markers with location data
- [x] Implement heatmap layer for case density visualization
- [ ] Add map controls (zoom, pan, layer toggle)
- [ ] Add popup/info window for case details on marker click
- [ ] Optimize map performance for large datasets

## Phase 5: Dashboard & Statistics
- [x] Create summary statistics cards (total cases, deaths, affected regions)
- [ ] Build weekly trend visualization
- [ ] Implement real-time data updates
- [ ] Add KPI indicators and metrics display
- [ ] Create responsive dashboard layout

## Phase 6: Admin Data Management
- [x] Build case data input form with validation
- [x] Create admin data table with sorting and pagination
- [x] Implement edit and delete functionality for cases
- [ ] Add bulk import functionality
- [x] Create confirmation dialogs for destructive actions
- [x] Add success/error notifications

## Phase 7: Filtering, Search & Export
- [x] Implement province filter dropdown (in MapView)
- [ ] Add date range picker for filtering
- [x] Add severity level filter (in MapView)
- [ ] Implement search functionality
- [x] Add CSV export button (in CaseTable)
- [ ] Add Excel export button
- [x] Test export functionality

## Phase 8: Testing & Polish
- [ ] Write comprehensive vitest tests
- [ ] Test map functionality across browsers
- [ ] Test responsive design on mobile/tablet
- [ ] Optimize performance (lazy loading, caching)
- [ ] Audit accessibility (keyboard navigation, ARIA labels)
- [ ] Final UI polish and refinement
- [ ] Test data export formats
- [ ] Fix Tailwind CSS utility class issues

## Phase 9: Delivery
- [ ] Create final checkpoint
- [ ] Prepare project for publishing
- [ ] Document setup and usage instructions

## Current Status
Phase 6-7 complete. Admin dashboard fully functional with:
- Case data form with province/regency selection
- Data table with sorting, pagination, and CSV export
- Statistics dashboard with real-time metrics
- Weekly trend charts (line and bar)
- All 17 backend tests passing

Remaining: Final polish, MapView improvements, and checkpoint creation.
