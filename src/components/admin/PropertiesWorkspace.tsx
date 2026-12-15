'use client';

import { useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Archive,
  ArrowDown,
  ArrowUp,
  Edit3,
  Eye,
  Images,
  Plus,
  Star,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  PROPERTY_CATEGORIES,
  PROPERTY_STATUS_LABELS,
  PROPERTY_SUBCATEGORIES,
} from '@/lib/domain/constants';
import { formatNaira, getSubcategoryLabel } from '@/lib/domain/format';
import type {
  LocationRecord,
  PropertyAmenity,
  PropertyCategory,
  PropertyRecord,
  PropertyStatus,
  PropertySubcategory,
  SellerRecord,
} from '@/types/domain';

export function PropertiesWorkspace({
  initialProperties,
  locations,
  amenities,
  sellers,
}: {
  initialProperties: PropertyRecord[];
  locations: LocationRecord[];
  amenities: PropertyAmenity[];
  sellers: SellerRecord[];
}) {
  const router = useRouter();
  const editorDialogRef = useRef<HTMLDialogElement>(null);
  const mediaDialogRef = useRef<HTMLDialogElement>(null);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [editing, setEditing] = useState<PropertyRecord | null>(null);
  const [mediaTarget, setMediaTarget] = useState<PropertyRecord | null>(null);

  // Form controlled fields
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<PropertyCategory>('residential');
  const [subcategory, setSubcategory] = useState<PropertySubcategory>('detached_duplex');
  const [locationId, setLocationId] = useState(locations[0]?.id ?? '');
  const [sellerId, setSellerId] = useState('');
  const [askingPrice, setAskingPrice] = useState('');
  const [status, setStatus] = useState<PropertyStatus>('draft');
  const [availabilityNote, setAvailabilityNote] = useState('Available for Private Viewing');
  const [summary, setSummary] = useState('');
  const [description, setDescription] = useState('');
  const [archStyle, setArchStyle] = useState('');
  const [bedrooms, setBedrooms] = useState('');
  const [bathrooms, setBathrooms] = useState('');
  const [toilets, setToilets] = useState('');
  const [parking, setParking] = useState('');
  const [landArea, setLandArea] = useState('');
  const [buildingArea, setBuildingArea] = useState('');
  const [displayLocation, setDisplayLocation] = useState('');
  const [exactAddress, setExactAddress] = useState('');
  const [ownerAddressAuth, setOwnerAddressAuth] = useState(false);
  const [companyAddressAuth, setCompanyAddressAuth] = useState(false);
  const [videoTourUrl, setVideoTourUrl] = useState('');
  const [selectedAmenities, setSelectedAmenities] = useState<string[]>([]);
  const [isFeatured, setIsFeatured] = useState(false);
  const [titleDocType, setTitleDocType] = useState('');
  const [titleVerified, setTitleVerified] = useState(false);
  const [titleEvidence, setTitleEvidence] = useState('');
  const [dueDiligenceNotes, setDueDiligenceNotes] = useState('');

  // 7-point mandatory publication checklist
  const [chkAuthority, setChkAuthority] = useState(false);
  const [chkIdentity, setChkIdentity] = useState(false);
  const [chkInfoReviewed, setChkInfoReviewed] = useState(false);
  const [chkDocsChecked, setChkDocsChecked] = useState(false);
  const [chkGenuineMedia, setChkGenuineMedia] = useState(false);
  const [chkPriceApproved, setChkPriceApproved] = useState(false);
  const [chkAdminApproved, setChkAdminApproved] = useState(false);

  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  // Media upload state
  const [mediaCaption, setMediaCaption] = useState('');
  const [mediaAlt, setMediaAlt] = useState('');
  const [mediaMakeCover, setMediaMakeCover] = useState(false);
  const [mediaUploading, setMediaUploading] = useState(false);
  const [mediaError, setMediaError] = useState('');
  const mediaFileInputRef = useRef<HTMLInputElement>(null);

  function openCreateModal() {
    setEditing(null);
    setTitle('');
    setCategory('residential');
    setSubcategory('detached_duplex');
    setLocationId(locations[0]?.id ?? '');
    setSellerId('');
    setAskingPrice('');
    setStatus('draft');
    setAvailabilityNote('Available for Private Viewing');
    setSummary('');
    setDescription('');
    setArchStyle('');
    setBedrooms('');
    setBathrooms('');
    setToilets('');
    setParking('');
    setLandArea('');
    setBuildingArea('');
    setDisplayLocation('');
    setExactAddress('');
    setOwnerAddressAuth(false);
    setCompanyAddressAuth(false);
    setVideoTourUrl('');
    setSelectedAmenities([]);
    setIsFeatured(false);
    setTitleDocType('');
    setTitleVerified(false);
    setTitleEvidence('');
    setDueDiligenceNotes('');
    setChkAuthority(false);
    setChkIdentity(false);
    setChkInfoReviewed(false);
    setChkDocsChecked(false);
    setChkGenuineMedia(false);
    setChkPriceApproved(false);
    setChkAdminApproved(false);
    setFormError('');
    editorDialogRef.current?.showModal();
  }

  function openEditModal(prop: PropertyRecord) {
    setEditing(prop);
    setTitle(prop.title);
    setCategory(prop.category);
    setSubcategory(prop.subcategory);
    setLocationId(prop.location_id);
    setSellerId(prop.seller_id ?? '');
    setAskingPrice(String(prop.asking_price_ngn));
    setStatus(prop.status);
    setAvailabilityNote(prop.availability_note);
    setSummary(prop.summary);
    setDescription(prop.description);
    setArchStyle(prop.architectural_style);
    setBedrooms(prop.bedrooms !== null ? String(prop.bedrooms) : '');
    setBathrooms(prop.bathrooms !== null ? String(prop.bathrooms) : '');
    setToilets(prop.toilets !== null ? String(prop.toilets) : '');
    setParking(prop.parking_spaces !== null ? String(prop.parking_spaces) : '');
    setLandArea(prop.land_area_sqm !== null ? String(prop.land_area_sqm) : '');
    setBuildingArea(prop.building_area_sqm !== null ? String(prop.building_area_sqm) : '');
    setDisplayLocation(prop.display_location_label);
    setExactAddress(prop.private_record?.confidential_exact_address ?? '');
    setOwnerAddressAuth(prop.private_record?.owner_address_disclosure_authorised ?? false);
    setCompanyAddressAuth(prop.private_record?.company_address_disclosure_approved ?? false);
    setVideoTourUrl(prop.video_tour_url ?? '');
    setSelectedAmenities(prop.amenities.map((a) => a.id));
    setIsFeatured(prop.is_featured);
    setTitleDocType(prop.title_document_type);
    setTitleVerified(prop.title_verified);
    setTitleEvidence(prop.private_record?.title_verification_evidence ?? '');
    setDueDiligenceNotes(prop.private_record?.due_diligence_notes ?? '');
    setChkAuthority(prop.written_authority_confirmed);
    setChkIdentity(prop.seller_identity_confirmed);
    setChkInfoReviewed(prop.property_info_reviewed);
    setChkDocsChecked(prop.documentation_checked);
    setChkGenuineMedia(prop.genuine_media_confirmed);
    setChkPriceApproved(prop.asking_price_approved);
    setChkAdminApproved(prop.admin_approved);
    setFormError('');
    editorDialogRef.current?.showModal();
  }

  async function handleSaveProperty(e: React.FormEvent) {
    e.preventDefault();
    setFormError('');
    setSaving(true);

    const payload = {
      title,
      category,
      subcategory,
      location_id: locationId,
      seller_id: sellerId || null,
      asking_price_ngn: askingPrice,
      status,
      availability_note: availabilityNote,
      summary,
      description,
      architectural_style: archStyle,
      bedrooms: bedrooms || null,
      bathrooms: bathrooms || null,
      toilets: toilets || null,
      parking_spaces: parking || null,
      land_area_sqm: landArea || null,
      building_area_sqm: buildingArea || null,
      display_location_label: displayLocation,
      confidential_exact_address: exactAddress,
      owner_address_disclosure_authorised: ownerAddressAuth,
      company_address_disclosure_approved: companyAddressAuth,
      video_tour_url: videoTourUrl,
      amenity_ids: selectedAmenities,
      is_featured: isFeatured,
      title_document_type: titleDocType,
      title_verified: titleVerified,
      title_verification_evidence: titleEvidence,
      due_diligence_notes: dueDiligenceNotes,
      written_authority_confirmed: chkAuthority,
      seller_identity_confirmed: chkIdentity,
      property_info_reviewed: chkInfoReviewed,
      documentation_checked: chkDocsChecked,
      genuine_media_confirmed: chkGenuineMedia,
      asking_price_approved: chkPriceApproved,
      admin_approved: chkAdminApproved,
    };

    try {
      const endpoint = editing
        ? `/api/admin/properties/${editing.id}`
        : '/api/admin/properties';
      const method = editing ? 'PATCH' : 'POST';

      const res = await fetch(endpoint, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        property?: PropertyRecord;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        setFormError(data.error ?? 'Unable to save property.');
        return;
      }

      editorDialogRef.current?.close();
      router.refresh();
    } catch {
      setFormError('Network error while saving property.');
    } finally {
      setSaving(false);
    }
  }

  async function handleArchiveProperty(prop: PropertyRecord) {
    if (
      !window.confirm(
        `Archive & withdraw "${prop.title}" (${prop.reference_code})? It will immediately be hidden from public inventory.`
      )
    ) {
      return;
    }

    const res = await fetch(`/api/admin/properties/${prop.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'archive' }),
    });
    if (res.ok) {
      router.refresh();
    }
  }

  function openMediaModal(prop: PropertyRecord) {
    setMediaTarget(prop);
    setMediaCaption('');
    setMediaAlt('');
    setMediaMakeCover(false);
    setMediaError('');
    mediaDialogRef.current?.showModal();
  }

  async function handleMediaUpload(e: React.FormEvent) {
    e.preventDefault();
    if (!mediaTarget) return;
    const file = mediaFileInputRef.current?.files?.[0];
    if (!file) {
      setMediaError('Choose an image or video file to upload.');
      return;
    }

    setMediaError('');
    setMediaUploading(true);
    const fd = new FormData();
    fd.set('file', file);
    fd.set('caption', mediaCaption);
    fd.set('alt_text', mediaAlt || mediaCaption || mediaTarget.title);
    fd.set('set_as_cover', String(mediaMakeCover));

    try {
      const res = await fetch(`/api/admin/properties/${mediaTarget.id}/media`, {
        method: 'POST',
        body: fd,
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setMediaError(data.error ?? 'Upload failed.');
        return;
      }
      if (mediaFileInputRef.current) mediaFileInputRef.current.value = '';
      setMediaCaption('');
      setMediaAlt('');
      setMediaMakeCover(false);
      mediaDialogRef.current?.close();
      router.refresh();
    } catch {
      setMediaError('Network error during upload.');
    } finally {
      setMediaUploading(false);
    }
  }

  async function handleSetCover(propId: string, mediaId: string) {
    const res = await fetch(`/api/admin/properties/${propId}/media`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ coverMediaId: mediaId }),
    });
    if (res.ok) {
      mediaDialogRef.current?.close();
      router.refresh();
    }
  }

  async function handleReorderMedia(prop: PropertyRecord, index: number, dir: -1 | 1) {
    const ids = prop.media.map((m) => m.id);
    const swapIdx = index + dir;
    if (swapIdx < 0 || swapIdx >= ids.length) return;
    const copy = [...ids];
    const tmp = copy[index]!;
    copy[index] = copy[swapIdx]!;
    copy[swapIdx] = tmp;

    const res = await fetch(`/api/admin/properties/${prop.id}/media`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ orderedMediaIds: copy }),
    });
    if (res.ok) {
      mediaDialogRef.current?.close();
      router.refresh();
    }
  }

  async function handleDeleteMedia(propId: string, mediaId: string) {
    setMediaError('');
    const res = await fetch(
      `/api/admin/properties/${propId}/media?mediaId=${encodeURIComponent(mediaId)}`,
      { method: 'DELETE' }
    );
    const data = (await res.json()) as { ok?: boolean; error?: string };
    if (!res.ok || !data.ok) {
      setMediaError(data.error ?? 'Unable to delete media.');
      return;
    }
    mediaDialogRef.current?.close();
    router.refresh();
  }

  const filtered = initialProperties.filter((p) => {
    const matchesStatus = statusFilter === 'all' || p.status === statusFilter;
    const matchesSearch =
      !search.trim() ||
      `${p.title} ${p.reference_code} ${p.location_name ?? ''}`
        .toLowerCase()
        .includes(search.toLowerCase().trim());
    return matchesStatus && matchesSearch;
  });

  // Keep mediaTarget synchronized with refreshed props if open
  const liveMediaTarget = mediaTarget
    ? initialProperties.find((p) => p.id === mediaTarget.id) ?? mediaTarget
    : null;

  return (
    <div className="space-y-6">
      <div className="pb-6 border-b border-stone flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="eyebrow-label text-champagne-dark mb-1">PROPERTY DESK / INVENTORY</p>
          <h1 className="font-editorial text-4xl sm:text-5xl text-charcoal">
            Property Portfolio & Publication Workflow
          </h1>
          <p className="mt-1 text-xs text-body-muted">
            Controlled workflow: Draft → Due Diligence → Approved → Published → Under Offer / Sold
            / Withdrawn.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 min-h-[46px] px-6 bg-charcoal text-offwhite text-xs font-semibold tracking-[0.15em] uppercase hover:bg-champagne hover:text-charcoal transition-colors cursor-pointer"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>Add Property</span>
        </button>
      </div>

      {/* Search & Status Filter */}
      <div className="bg-offwhite border border-stone p-4 flex flex-col sm:flex-row gap-3">
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by property title, reference code, or location..."
          aria-label="Search property records"
          className="flex-1 min-h-[44px] px-3.5 bg-ivory/60 border border-stone text-sm"
        />
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          aria-label="Filter by workflow status"
          className="min-h-[44px] px-3.5 bg-ivory/60 border border-stone text-sm"
        >
          <option value="all">All Statuses ({initialProperties.length})</option>
          {Object.entries(PROPERTY_STATUS_LABELS).map(([val, label]) => (
            <option key={val} value={val}>
              {label}
            </option>
          ))}
        </select>
      </div>

      {/* Property Records Table / Cards */}
      {filtered.length === 0 ? (
        <div className="bg-offwhite border border-stone p-12 text-center space-y-3">
          <h2 className="font-editorial text-3xl text-charcoal">No matching property records</h2>
          <p className="text-xs text-body-muted max-w-md mx-auto leading-relaxed">
            Create a draft property record once you receive owner details, upload genuine property
            imagery, and complete the 7-point compliance gate prior to publishing.
          </p>
        </div>
      ) : (
        <div
          tabIndex={0}
          role="region"
          aria-label="Represented property inventory"
          className="astra-table-region bg-offwhite border border-stone"
        >
          <table className="astra-data-table stack-mobile text-left text-xs">
            <caption className="visually-hidden">Property inventory and publication statuses</caption>
            <thead className="bg-ivory-deep border-b border-stone text-[0.65rem] uppercase tracking-[0.15em] text-muted">
              <tr>
                <th scope="col" className="p-4">Property</th>
                <th scope="col" className="p-4">Location & Type</th>
                <th scope="col" className="p-4">Asking Price</th>
                <th scope="col" className="p-4">Media</th>
                <th scope="col" className="p-4">Status</th>
                <th scope="col" className="p-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone/70">
              {filtered.map((prop) => {
                const cover = prop.media.find((m) => m.media_type === 'image');
                return (
                  <tr key={prop.id} className="hover:bg-ivory/40">
                    <td data-label="Property" className="p-4">
                      <div className="flex items-center gap-3">
                        {cover ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={cover.public_url}
                            alt=""
                            className="w-14 h-11 object-cover border border-stone shrink-0"
                          />
                        ) : (
                          <div className="w-14 h-11 bg-ivory-deep border border-stone grid place-items-center font-editorial text-lg text-muted shrink-0">
                            A
                          </div>
                        )}
                        <div>
                          <p className="font-semibold text-sm text-charcoal">{prop.title}</p>
                          <p className="text-[0.68rem] text-muted">
                            {prop.reference_code} {prop.is_featured ? '· ★ Featured' : ''}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td data-label="Location & Type" className="p-4">
                      <p className="text-charcoal font-medium">{prop.location_name}</p>
                      <p className="text-muted">{getSubcategoryLabel(prop.subcategory)}</p>
                    </td>
                    <td data-label="Asking Price" className="p-4 font-medium text-charcoal">
                      {formatNaira(prop.asking_price_ngn)}
                    </td>
                    <td data-label="Media" className="p-4">
                      <button
                        type="button"
                        onClick={() => openMediaModal(prop)}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 border border-stone bg-ivory hover:border-charcoal text-charcoal cursor-pointer"
                      >
                        <Images className="w-3.5 h-3.5 text-champagne-dark" aria-hidden="true" />
                        <span>{prop.media.length} File(s)</span>
                      </button>
                    </td>
                    <td data-label="Status" className="p-4">
                      <span
                        className={`inline-block px-2.5 py-1 text-[0.65rem] font-semibold uppercase tracking-[0.12em] border ${
                          prop.status === 'published'
                            ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                            : prop.status === 'sold'
                            ? 'bg-amber-50 border-amber-300 text-amber-900'
                            : 'bg-ivory border-stone text-body-muted'
                        }`}
                      >
                        {PROPERTY_STATUS_LABELS[prop.status]}
                      </span>
                    </td>
                    <td data-label="Actions" className="p-4 text-right">
                      <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                        <Link
                          href={`/admin/properties/${prop.id}/preview`}
                          aria-label={`Preview ${prop.title}`}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-stone hover:border-charcoal text-charcoal"
                        >
                          <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Preview</span>
                        </Link>
                        <button
                          type="button"
                          onClick={() => openEditModal(prop)}
                          aria-label={`Edit ${prop.title}`}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-stone hover:border-charcoal text-charcoal cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleArchiveProperty(prop)}
                          aria-label={`Archive ${prop.title}`}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-stone hover:border-red-600 text-red-700 cursor-pointer"
                        >
                          <Archive className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* CREATE / EDIT PROPERTY DIALOG */}
      <dialog
        ref={editorDialogRef}
        aria-labelledby="prop-editor-title"
        className="w-[min(920px,95dvw)] max-h-[92dvh] bg-offwhite text-charcoal border border-stone p-0 m-auto shadow-2xl"
      >
        <form onSubmit={handleSaveProperty} className="p-6 sm:p-8 max-h-[92dvh] overflow-y-auto space-y-6">
          <div className="flex items-center justify-between gap-4 pb-4 border-b border-stone">
            <div>
              <p className="eyebrow-label text-champagne-dark">
                {editing ? `EDIT ${editing.reference_code}` : 'NEW PROPERTY MANDATE RECORD'}
              </p>
              <h1 id="prop-editor-title" className="font-editorial text-3xl">
                {editing ? 'Edit Property Record' : 'Create Property Record'}
              </h1>
            </div>
            <button
              type="button"
              onClick={() => editorDialogRef.current?.close()}
              aria-label="Close property dialog"
              className="min-h-[42px] min-w-[42px] inline-grid place-items-center border border-stone cursor-pointer"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="sm:col-span-2 lg:col-span-3">
              <label htmlFor="pe-title" className="block text-xs font-semibold uppercase tracking-[0.08em] text-body-muted mb-1">
                Property Title *
              </label>
              <input
                id="pe-title"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Five-Bedroom Contemporary Detached Residence with Swimming Pool"
                className="w-full min-h-[46px] px-3.5 bg-ivory/60 border border-stone"
              />
            </div>

            <div>
              <label htmlFor="pe-cat" className="block text-xs font-semibold uppercase tracking-[0.08em] text-body-muted mb-1">
                Category *
              </label>
              <select
                id="pe-cat"
                value={category}
                onChange={(e) => {
                  const nextCat = e.target.value as PropertyCategory;
                  setCategory(nextCat);
                  const firstSub = PROPERTY_SUBCATEGORIES.find((s) => s.category === nextCat);
                  if (firstSub) setSubcategory(firstSub.value);
                }}
                className="w-full min-h-[46px] px-3 bg-ivory/60 border border-stone"
              >
                {Object.entries(PROPERTY_CATEGORIES).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="pe-subcat" className="block text-xs font-semibold uppercase tracking-[0.08em] text-body-muted mb-1">
                Subcategory *
              </label>
              <select
                id="pe-subcat"
                value={subcategory}
                onChange={(e) => setSubcategory(e.target.value as PropertySubcategory)}
                className="w-full min-h-[46px] px-3 bg-ivory/60 border border-stone"
              >
                {PROPERTY_SUBCATEGORIES.filter((s) => s.category === category).map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="pe-loc" className="block text-xs font-semibold uppercase tracking-[0.08em] text-body-muted mb-1">
                Lagos Neighbourhood *
              </label>
              <select
                id="pe-loc"
                value={locationId}
                onChange={(e) => setLocationId(e.target.value)}
                className="w-full min-h-[46px] px-3 bg-ivory/60 border border-stone"
              >
                {locations.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="pe-price" className="block text-xs font-semibold uppercase tracking-[0.08em] text-body-muted mb-1">
                Asking Price (₦ NGN) *
              </label>
              <input
                id="pe-price"
                type="number"
                required
                min="1"
                value={askingPrice}
                onChange={(e) => setAskingPrice(e.target.value)}
                placeholder="350000000"
                className="w-full min-h-[46px] px-3.5 bg-ivory/60 border border-stone"
              />
            </div>

            <div>
              <label htmlFor="pe-status" className="block text-xs font-semibold uppercase tracking-[0.08em] text-body-muted mb-1">
                Publication Workflow Status *
              </label>
              <select
                id="pe-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as PropertyStatus)}
                className="w-full min-h-[46px] px-3 bg-ivory/60 border border-stone"
              >
                {Object.entries(PROPERTY_STATUS_LABELS).map(([k, label]) => (
                  <option key={k} value={k}>
                    {label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="pe-seller" className="block text-xs font-semibold uppercase tracking-[0.08em] text-body-muted mb-1">
                Linked Seller / Owner (Private)
              </label>
              <select
                id="pe-seller"
                value={sellerId}
                onChange={(e) => setSellerId(e.target.value)}
                className="w-full min-h-[46px] px-3 bg-ivory/60 border border-stone"
              >
                <option value="">— Select Seller Record —</option>
                {sellers.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.full_name} ({s.phone})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="pe-beds" className="block text-xs font-semibold uppercase tracking-[0.08em] text-body-muted mb-1">
                Bedrooms
              </label>
              <input
                id="pe-beds"
                type="number"
                min="0"
                value={bedrooms}
                onChange={(e) => setBedrooms(e.target.value)}
                className="w-full min-h-[46px] px-3 bg-ivory/60 border border-stone"
              />
            </div>

            <div>
              <label htmlFor="pe-baths" className="block text-xs font-semibold uppercase tracking-[0.08em] text-body-muted mb-1">
                Bathrooms
              </label>
              <input
                id="pe-baths"
                type="number"
                min="0"
                value={bathrooms}
                onChange={(e) => setBathrooms(e.target.value)}
                className="w-full min-h-[46px] px-3 bg-ivory/60 border border-stone"
              />
            </div>

            <div>
              <label htmlFor="pe-toilets" className="block text-xs font-semibold uppercase tracking-[0.08em] text-body-muted mb-1">
                Toilets
              </label>
              <input
                id="pe-toilets"
                type="number"
                min="0"
                value={toilets}
                onChange={(e) => setToilets(e.target.value)}
                className="w-full min-h-[46px] px-3 bg-ivory/60 border border-stone"
              />
            </div>

            <div>
              <label htmlFor="pe-parking" className="block text-xs font-semibold uppercase tracking-[0.08em] text-body-muted mb-1">
                Parking Spaces
              </label>
              <input
                id="pe-parking"
                type="number"
                min="0"
                value={parking}
                onChange={(e) => setParking(e.target.value)}
                className="w-full min-h-[46px] px-3 bg-ivory/60 border border-stone"
              />
            </div>

            <div>
              <label htmlFor="pe-land" className="block text-xs font-semibold uppercase tracking-[0.08em] text-body-muted mb-1">
                Land Area (sqm)
              </label>
              <input
                id="pe-land"
                type="number"
                min="0"
                value={landArea}
                onChange={(e) => setLandArea(e.target.value)}
                className="w-full min-h-[46px] px-3 bg-ivory/60 border border-stone"
              />
            </div>

            <div>
              <label htmlFor="pe-bldg" className="block text-xs font-semibold uppercase tracking-[0.08em] text-body-muted mb-1">
                Building Area (sqm)
              </label>
              <input
                id="pe-bldg"
                type="number"
                min="0"
                value={buildingArea}
                onChange={(e) => setBuildingArea(e.target.value)}
                className="w-full min-h-[46px] px-3 bg-ivory/60 border border-stone"
              />
            </div>

            <div>
              <label htmlFor="pe-arch" className="block text-xs font-semibold uppercase tracking-[0.08em] text-body-muted mb-1">
                Architectural Style
              </label>
              <input
                id="pe-arch"
                value={archStyle}
                onChange={(e) => setArchStyle(e.target.value)}
                placeholder="e.g. Contemporary Tropical Modern"
                className="w-full min-h-[46px] px-3 bg-ivory/60 border border-stone"
              />
            </div>

            <div>
              <label htmlFor="pe-titledoc" className="block text-xs font-semibold uppercase tracking-[0.08em] text-body-muted mb-1">
                Title Document Type
              </label>
              <input
                id="pe-titledoc"
                value={titleDocType}
                onChange={(e) => setTitleDocType(e.target.value)}
                placeholder="e.g. Governor's Consent / C of O"
                className="w-full min-h-[46px] px-3 bg-ivory/60 border border-stone"
              />
            </div>

            <div>
              <label htmlFor="pe-video" className="block text-xs font-semibold uppercase tracking-[0.08em] text-body-muted mb-1">
                Hosted Video Tour URL (Optional)
              </label>
              <input
                id="pe-video"
                type="url"
                value={videoTourUrl}
                onChange={(e) => setVideoTourUrl(e.target.value)}
                placeholder="https://..."
                className="w-full min-h-[46px] px-3 bg-ivory/60 border border-stone"
              />
            </div>

            <div className="sm:col-span-2 lg:col-span-3">
              <label htmlFor="pe-summary" className="block text-xs font-semibold uppercase tracking-[0.08em] text-body-muted mb-1">
                Editorial Summary (1–2 sentences)
              </label>
              <input
                id="pe-summary"
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                className="w-full min-h-[46px] px-3.5 bg-ivory/60 border border-stone"
              />
            </div>

            <div className="sm:col-span-2 lg:col-span-3">
              <label htmlFor="pe-desc" className="block text-xs font-semibold uppercase tracking-[0.08em] text-body-muted mb-1">
                Full Verified Property Description *
              </label>
              <textarea
                id="pe-desc"
                rows={4}
                required
                minLength={20}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Enter verified architectural details, layout, and material facts only..."
                className="w-full p-3.5 bg-ivory/60 border border-stone"
              />
            </div>
          </div>

          {/* Amenities */}
          <fieldset className="p-4 bg-ivory/55 border border-stone">
            <legend className="px-2 text-xs font-semibold uppercase tracking-[0.12em] text-charcoal">
              Amenities & Features
            </legend>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {amenities.map((am) => {
                const checked = selectedAmenities.includes(am.id);
                return (
                  <label key={am.id} className="flex items-center gap-2 text-xs text-charcoal py-1 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() =>
                        setSelectedAmenities((prev) =>
                          prev.includes(am.id) ? prev.filter((x) => x !== am.id) : [...prev, am.id]
                        )
                      }
                      className="w-4 h-4 accent-charcoal"
                    />
                    <span>{am.name}</span>
                  </label>
                );
              })}
            </div>
          </fieldset>

          {/* Confidential Exact Address & Title Verification Safeguards */}
          <fieldset className="p-4 bg-ivory/55 border border-stone space-y-3">
            <legend className="px-2 text-xs font-semibold uppercase tracking-[0.12em] text-champagne-dark">
              Confidential Seller Address & Due Diligence Vault (Private)
            </legend>
            <div>
              <label htmlFor="pe-exact-addr" className="block text-xs font-semibold uppercase tracking-[0.08em] text-body-muted mb-1">
                Exact Street / Plot Address (Hidden from public unless dual-authorised below)
              </label>
              <input
                id="pe-exact-addr"
                value={exactAddress}
                onChange={(e) => setExactAddress(e.target.value)}
                className="w-full min-h-[44px] px-3 bg-offwhite border border-stone"
              />
            </div>
            <div className="flex flex-col sm:flex-row gap-4 text-xs">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={ownerAddressAuth}
                  onChange={(e) => setOwnerAddressAuth(e.target.checked)}
                  className="w-4 h-4 accent-charcoal"
                />
                <span>Property owner authorised exact address disclosure</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={companyAddressAuth}
                  onChange={(e) => setCompanyAddressAuth(e.target.checked)}
                  className="w-4 h-4 accent-charcoal"
                />
                <span>Astra Homes approved public address disclosure</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isFeatured}
                  onChange={(e) => setIsFeatured(e.target.checked)}
                  className="w-4 h-4 accent-charcoal"
                />
                <span>Feature on Homepage</span>
              </label>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              <div>
                <label className="flex items-center gap-2 text-xs font-semibold mb-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={titleVerified}
                    onChange={(e) => setTitleVerified(e.target.checked)}
                    className="w-4 h-4 accent-charcoal"
                  />
                  <span>Mark Title as Documented & Verified</span>
                </label>
                <input
                  value={titleEvidence}
                  onChange={(e) => setTitleEvidence(e.target.value)}
                  placeholder="Required if verified: Registry search / solicitor ref..."
                  className="w-full min-h-[42px] px-3 bg-offwhite border border-stone text-xs"
                />
              </div>
              <div>
                <label htmlFor="pe-dd-notes" className="block text-xs font-semibold mb-1.5">
                  Internal Due Diligence Notes (Private)
                </label>
                <input
                  id="pe-dd-notes"
                  value={dueDiligenceNotes}
                  onChange={(e) => setDueDiligenceNotes(e.target.value)}
                  placeholder="Internal inspection & mandate notes..."
                  className="w-full min-h-[42px] px-3 bg-offwhite border border-stone text-xs"
                />
              </div>
            </div>
          </fieldset>

          {/* 7-Point Mandatory Publication Compliance Gate */}
          <fieldset className="p-5 bg-ivory border border-champagne space-y-2.5">
            <legend className="px-2 text-xs font-semibold uppercase tracking-[0.14em] text-charcoal">
              Mandatory 7-Point Publication Gate (Required before status = Published)
            </legend>
            <p className="text-xs text-body-muted mb-2">
              Note: At least 1 genuine photograph must also be uploaded via the Media button on the
              property row before setting status to Published.
            </p>
            {[
              {
                id: 'chk-1',
                checked: chkAuthority,
                set: setChkAuthority,
                label: '1. Written authority / signed mandate to market the property obtained',
              },
              {
                id: 'chk-2',
                checked: chkIdentity,
                set: setChkIdentity,
                label: '2. Seller or authorised representative identity confirmed',
              },
              {
                id: 'chk-3',
                checked: chkInfoReviewed,
                set: setChkInfoReviewed,
                label: '3. Property measurements, specifications & material claims reviewed',
              },
              {
                id: 'chk-4',
                checked: chkDocsChecked,
                set: setChkDocsChecked,
                label: '4. Supporting ownership & title documentation checked',
              },
              {
                id: 'chk-5',
                checked: chkGenuineMedia,
                set: setChkGenuineMedia,
                label: '5. Genuine property photographs uploaded (no stock/editorial substitutes)',
              },
              {
                id: 'chk-6',
                checked: chkPriceApproved,
                set: setChkPriceApproved,
                label: '6. Asking price confirmed and approved with owner',
              },
              {
                id: 'chk-7',
                checked: chkAdminApproved,
                set: setChkAdminApproved,
                label: '7. Final Founder / Administrative publication sign-off',
              },
            ].map((item) => (
              <label key={item.id} className="flex items-center gap-2.5 text-xs text-charcoal cursor-pointer">
                <input
                  type="checkbox"
                  checked={item.checked}
                  onChange={(e) => item.set(e.target.checked)}
                  className="w-4 h-4 accent-charcoal"
                />
                <span>{item.label}</span>
              </label>
            ))}
          </fieldset>

          {formError && (
            <p role="alert" className="p-3 bg-red-50 border border-red-200 text-xs text-red-700">
              {formError}
            </p>
          )}

          <div className="pt-4 border-t border-stone flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => editorDialogRef.current?.close()}
              className="min-h-[46px] px-5 border border-stone text-xs font-semibold uppercase tracking-[0.14em] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="min-h-[46px] px-7 bg-charcoal text-offwhite text-xs font-semibold uppercase tracking-[0.15em] hover:bg-champagne hover:text-charcoal transition-colors cursor-pointer"
            >
              {saving ? 'Saving...' : editing ? 'Save Property Changes' : 'Create Property Record'}
            </button>
          </div>
        </form>
      </dialog>

      {/* PROPERTY MEDIA MANAGER DIALOG */}
      <dialog
        ref={mediaDialogRef}
        aria-labelledby="media-mgr-title"
        className="w-[min(860px,95dvw)] max-h-[92dvh] bg-offwhite text-charcoal border border-stone p-0 m-auto shadow-2xl"
      >
        {liveMediaTarget && (
          <div className="p-6 sm:p-8 max-h-[92dvh] overflow-y-auto space-y-6">
            <div className="flex items-center justify-between gap-4 pb-4 border-b border-stone">
              <div>
                <p className="eyebrow-label text-champagne-dark">
                  GENUINE PROPERTY MEDIA · {liveMediaTarget.reference_code}
                </p>
                <h1 id="media-mgr-title" className="font-editorial text-3xl">
                  {liveMediaTarget.title}
                </h1>
              </div>
              <button
                type="button"
                onClick={() => mediaDialogRef.current?.close()}
                aria-label="Close media manager"
                className="min-h-[42px] min-w-[42px] inline-grid place-items-center border border-stone cursor-pointer"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            {/* Upload Genuine Photograph or Video */}
            <form onSubmit={handleMediaUpload} className="p-5 bg-ivory border border-stone space-y-4">
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-charcoal">
                Upload Genuine Property Photograph or Video Tour
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label htmlFor="pm-file" className="block text-xs text-body-muted mb-1">
                    Select File (JPEG, PNG, WebP, AVIF up to 12 MB · MP4, WebM, MOV up to 50 MB) *
                  </label>
                  <input
                    ref={mediaFileInputRef}
                    id="pm-file"
                    type="file"
                    required
                    accept="image/jpeg,image/png,image/webp,image/avif,video/mp4,video/webm,video/quicktime"
                    className="text-xs file:mr-3 file:py-2 file:px-4 file:border-0 file:bg-charcoal file:text-offwhite file:text-xs file:font-semibold file:uppercase file:cursor-pointer"
                  />
                </div>
                <div>
                  <label htmlFor="pm-caption" className="block text-xs text-body-muted mb-1">
                    Gallery Caption
                  </label>
                  <input
                    id="pm-caption"
                    value={mediaCaption}
                    onChange={(e) => setMediaCaption(e.target.value)}
                    placeholder="e.g. Principal living room & courtyard view"
                    className="w-full min-h-[42px] px-3 bg-offwhite border border-stone text-xs"
                  />
                </div>
                <div>
                  <label htmlFor="pm-alt" className="block text-xs text-body-muted mb-1">
                    Accessible Alt Description
                  </label>
                  <input
                    id="pm-alt"
                    value={mediaAlt}
                    onChange={(e) => setMediaAlt(e.target.value)}
                    placeholder="Describe what appears in the photograph"
                    className="w-full min-h-[42px] px-3 bg-offwhite border border-stone text-xs"
                  />
                </div>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-4">
                <label className="flex items-center gap-2 text-xs cursor-pointer">
                  <input
                    type="checkbox"
                    checked={mediaMakeCover}
                    onChange={(e) => setMediaMakeCover(e.target.checked)}
                    className="w-4 h-4 accent-charcoal"
                  />
                  <span>Set as primary cover photograph</span>
                </label>
                <button
                  type="submit"
                  disabled={mediaUploading}
                  className="inline-flex items-center gap-2 min-h-[42px] px-5 bg-charcoal text-offwhite text-xs font-semibold uppercase tracking-[0.14em] cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{mediaUploading ? 'Uploading...' : 'Upload Media'}</span>
                </button>
              </div>
            </form>

            {mediaError && (
              <p role="alert" className="p-3 bg-red-50 border border-red-200 text-xs text-red-700">
                {mediaError}
              </p>
            )}

            {/* Existing Gallery Items */}
            {liveMediaTarget.media.length === 0 ? (
              <p className="p-8 bg-ivory/50 border border-stone text-center text-xs text-muted">
                No photographs or videos uploaded for this property yet.
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {liveMediaTarget.media.map((item, idx) => (
                  <div key={item.id} className="bg-ivory/50 border border-stone p-3 space-y-2.5">
                    <div className="relative aspect-[16/10] bg-charcoal overflow-hidden">
                      {item.media_type === 'video' ? (
                        <video src={item.public_url} controls className="w-full h-full object-cover" />
                      ) : (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={item.public_url}
                          alt={item.alt_text || liveMediaTarget.title}
                          className="w-full h-full object-cover"
                        />
                      )}
                      {item.is_cover && (
                        <span className="absolute top-2 left-2 px-2 py-0.5 bg-champagne text-charcoal text-[0.6rem] font-semibold uppercase tracking-[0.12em]">
                          Cover Image
                        </span>
                      )}
                    </div>
                    <div className="text-xs">
                      <p className="font-medium text-charcoal truncate">
                        {item.caption || item.file_name}
                      </p>
                      <p className="text-[0.68rem] text-muted">
                        Order #{idx + 1} · {(item.file_size_bytes / 1024).toFixed(0)} KB
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 pt-1">
                      {item.media_type === 'image' && !item.is_cover && (
                        <button
                          type="button"
                          onClick={() => handleSetCover(liveMediaTarget.id, item.id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 border border-stone bg-offwhite text-[0.68rem] font-semibold uppercase cursor-pointer"
                        >
                          <Star className="w-3 h-3 text-champagne-dark" aria-hidden="true" />
                          <span>Set Cover</span>
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => handleReorderMedia(liveMediaTarget, idx, -1)}
                        aria-label="Move earlier"
                        className="p-1.5 border border-stone bg-offwhite disabled:opacity-40 cursor-pointer"
                      >
                        <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === liveMediaTarget.media.length - 1}
                        onClick={() => handleReorderMedia(liveMediaTarget, idx, 1)}
                        aria-label="Move later"
                        className="p-1.5 border border-stone bg-offwhite disabled:opacity-40 cursor-pointer"
                      >
                        <ArrowDown className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteMedia(liveMediaTarget.id, item.id)}
                        aria-label={`Delete ${item.file_name}`}
                        className="ml-auto inline-flex items-center gap-1 px-2.5 py-1 border border-red-200 text-red-700 bg-offwhite text-[0.68rem] uppercase cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" aria-hidden="true" />
                        <span>Remove</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </dialog>
    </div>
  );
}
