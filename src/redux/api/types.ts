// API Types for RTK Query endpoints

export type Uri = string;

// Base JSON-LD entity interface
export interface JsonLdEntity {
  '@id': Uri;
  '@type': string;
}

// Common Hydra JSON-LD response structure
export interface HydraCollection<T> {
  'hydra:member': T[];
  'hydra:totalItems': number;
  'hydra:view'?: {
    '@id': Uri;
    '@type': string;
    'hydra:first'?: string;
    'hydra:last'?: string;
    'hydra:previous'?: string;
    'hydra:next'?: string;
  };
}

export interface HydraError {
  '@type': string;
  'hydra:title': string;
  'hydra:description': string;
}

export type GeoCoordinates = {
  latitude: number;
  longitude: number;
};

export type StorePackage = JsonLdEntity & {
  name: string;
};

export type PackageSet = {
  id: number;
  name: string;
};

export type Address = JsonLdEntity & {
  id: number;
  streetAddress: string;
  addressLocality: string;
  addressCountry: string;
  addressRegion?: string;
  postalCode: string;
  geo: GeoCoordinates;
  name?: string;
  description?: string;
  contactName?: string;
  telephone?: string;
  company?: string;
};

export type TimeSlot = JsonLdEntity & {
  id: number;
  name: string;
  interval: string;
  workingDaysOnly: boolean;
  priorNotice?: string;
  openingHours?: string[];
  choices?: TimeSlotChoice[];
};

export type StoreTimeSlot = JsonLdEntity & {
  id: number;
  name: string;
};

export type TimeSlotChoice = {
  // "2025-07-24T07:00:00Z/2025-07-25T06:59:00Z"
  value: string;
  label: string;
};

export type TimeSlotChoices = {
  choices: TimeSlotChoice[];
};

export type Store = JsonLdEntity & {
  id: number;
  name: string;
  enabled: boolean;
  address: Address;
  timeSlot?: Uri;
  timeSlots: Uri[];
  pricingRuleSet?: Uri;
  prefillPickupAddress: boolean;
  weightRequired: boolean;
  packagesRequired: boolean;
  multiDropEnabled: boolean;
  multiPickupEnabled: boolean;
};

export type Warehouse = JsonLdEntity & {
  id: number;
  name: string;
  address: Address;
};

export type PaymentMethod = {
  type: string;
};

export type PaymentMethodsOutput = {
  methods: PaymentMethod[];
};

export type PricingRuleTarget = 'DELIVERY' | 'TASK' | 'LEGACY_TARGET_DYNAMIC';

export type PricingRule = JsonLdEntity & {
  id: number;
  target: PricingRuleTarget;
  position: number;
  name?: string;
  expression: string;
  expressionAst: object;
  price: string;
  priceAst: object;
};

export type PricingRuleSet = JsonLdEntity & {
  id: number;
  name: string;
  strategy: string;
  // options: Record<string, any>
  rules: PricingRule[];
};

/**
 * Task status enumeration
 */
export type TaskStatus = 'TODO' | 'DOING' | 'DONE' | 'FAILED' | 'CANCELLED';

/**
 * Task type enumeration
 */
export type TaskType = 'PICKUP' | 'DROPOFF';

export type PostDeliveryBody = {
  store: Uri;
  pickup: CreatePickupOrDropoffTaskPayload;
  dropoff: CreatePickupOrDropoffTaskPayload;
  order?: OrderPayload;
};

type BaseAddressFields = {
  streetAddress: string;
  geo: Omit<GeoCoordinates, '@type'>;
  name: string;
  contactName: string;
  telephone: string;
  description: string;
}

type BaseTaskFields = {
  address: BaseAddressFields;
  comments?: string;
  packages?: { type: string; quantity: number }[];
  tags?: number[];
  weight?: number;
  doorstep?: boolean;
};

type BaseTimeSlotFields = {
  timeSlotUrl: Uri;
  timeSlot: string;
  after?: never;
  before?: never;
};

type BaseDateTimeFields = {
  after?: string;
  before: string;
  timeSlotUrl?: never;
  timeSlot?: never;
};

export type CreatePickupOrDropoffTaskPayload = BaseTaskFields & (
  | BaseTimeSlotFields
  | BaseDateTimeFields
  );

export type CreateAnyTaskPayload = CreatePickupOrDropoffTaskPayload & {
  type: TaskType;
};

export type PutDeliveryBody = {
  store: Uri,
  pickup?: EditTaskPayload;
  dropoff?: EditTaskPayload;
  tasks?: EditTaskPayload[];
  order?: OrderPayload;
}

export type EditTaskPayload = Partial<CreateAnyTaskPayload> & {
  id: number;
}

export type OrderPayload = {
  manualSupplements?: ManualSupplementValues[];
  paymentMethod?: string;
  arbitraryPrice?: {
    variantName: string;
    variantPrice: number;
  };
};

export type ManualSupplementValues = {
  pricingRule: Uri;
  quantity: number;
};

export type FailureReasonMetadata = {
  type?: string;
  name: string;
  value: unknown;
  label?: string;
};

export type FailureReason = {
  code: string;
  description: string;
  metadata?: FailureReasonMetadata[];
};

export type Incident = JsonLdEntity & {
  id: number;
  title?: string;
  status: string;
  priority: number;
  failureReasonCode?: string;
  description?: string;
  events: IncidentEvent[];
  createdBy?: Uri;
  metadata: Record<string, unknown>;
  createdAt: string;
  updatedAt?: string;
};

export type IncidentEvent = {
  id: number;
  type: string;
  message?: string;
  metadata: Record<string, unknown>;
  createdBy?: Uri;
  createdAt: string;
};

export type IncidentPayload = {
  description: string;
  failureReasonCode: string;
  task: Uri;
  metadata?: SuggestionPayload | unknown[];
};

export type SuggestionPayload = {
  suggestion: IncidentMetadataSuggestion;
};

export type IncidentMetadataSuggestion = {
  id?: number; // Delivery id
  // tasks: TaskPayload[];
  tasks: EditTaskPayload[];
  order: OrderPayload;
};

export type ShiftActivity = JsonLdEntity & {
  id: number;
  slug: string;
  label: string;
  color: string | null;
};

export type ShiftUser = {
  '@id': Uri;
  '@type': string;
  username: string;
};

// Worked time of an assignment, when it differs from the plan — declared by
// the courier, or validated by a dispatcher from the clock-in/out (time
// tracking). See the web app's ShiftTimeAdjustment.
export type ShiftTimeAdjustment = {
  startsAt: string;
  endsAt: string;
  breakMinutes: number;
  comment?: string | null;
  source?: 'report' | 'duty';
  validatedAt?: string | null;
};

export type ShiftAssignment = JsonLdEntity & {
  user: ShiftUser;
  createdAt: string;
  adjustment?: ShiftTimeAdjustment | null;
};

// GET/PUT /api/me/duty — whether the courier is clocked in (time tracking)
export type DutyStatus = {
  enabled: boolean;
  onDuty: boolean;
  since: string | null;
  currentShift: {
    shift: Uri;
    activity: string;
    startsAt: string;
    endsAt: string;
  } | null;
};

export type TimeTrackingStatus =
  | 'upcoming'
  | 'missing'
  | 'open'
  | 'pending'
  | 'reported'
  | 'validated';

// One of the courier's planned shifts vs their clock-in/out
export type TimeTrackingEntry = {
  shift: Uri;
  plannedStartsAt: string;
  plannedEndsAt: string;
  clockIn: string | null;
  clockOut: string | null;
  workedMinutes: number;
  status: TimeTrackingStatus;
};

// One clock-in/out of the courier, with the published shift it counts against
export type DutySession = {
  startedAt: string;
  endedAt: string | null; // null while still on duty
  workedMinutes: number;
  shift: Uri | null;
  activity: string | null;
};

export type MyTimeTracking = {
  week: string | null;
  enabled: boolean;
  entries: TimeTrackingEntry[];
  // Missing on servers older than the clock-ins screen
  sessions?: DutySession[];
};

export type ShiftWaitlistEntry = JsonLdEntity & {
  user: ShiftUser;
  createdAt: string;
};

// A shift's own schedule week is not published/visible to couriers unless a
// dispatcher has published it — see the web app's SchedulePublication entity.
export type Shift = JsonLdEntity & {
  id: number;
  // Slug of a ShiftActivity (e.g. "delivery"), not an IRI — see the web app's
  // Shift::$activity.
  activity: string;
  startsAt: string;
  endsAt: string;
  slots: number;
  breakMinutes: number;
  comment?: string | null;
  assignments: ShiftAssignment[];
  waitlist: ShiftWaitlistEntry[];
  requiredSkills: Uri[];
};

export type HolidayRequestStatus = 'pending' | 'approved' | 'rejected';

// A sick leave is recorded by a dispatcher, never requested from the app, and
// is approved right away
export type HolidayRequestType = 'holiday' | 'sick_leave';

export type HolidayRequest = JsonLdEntity & {
  id: number;
  startDate: string;
  endDate: string;
  status: HolidayRequestStatus;
  // Missing on instances that predate sick leaves: those are all holidays
  type?: HolidayRequestType;
  comment?: string | null;
  createdAt: string;
};

export type HolidayRequestPayload = {
  startDate: string;
  endDate: string;
  comment?: string;
};

/**
 * One filter offered by the server (`GET /api/shop_filters`), already
 * translated. When the instance has a custom homepage, these mirror its shop
 * collections, in the same order; otherwise the server builds a default set
 * out of what it actually has.
 *
 * `filter` and `value` are the query parameter to send to
 * `GET /api/restaurants` to get the shops behind it.
 */
export type ShopFilter = {
  // "category|featured", "cuisine|italian"… unique across the list.
  id: string;
  filter: 'category' | 'cuisine' | 'type' | 'collection';
  value: string;
  label: string;
};

export type ShopFiltersResource = JsonLdEntity & {
  filters: ShopFilter[];
};

/**
 * One cuisine of the strip shown above the shops list.
 *
 * A ShopFilter with an icon, so it can be sent to `GET /api/restaurants` the
 * same way; `icon` is the SVG markup itself, rendered by the server from the
 * same icon the website shows, and is null for a cuisine with no icon set.
 */
export type ShopCuisine = ShopFilter & {
  filter: 'cuisine';
  icon: string | null;
};

export type ShopCuisinesResource = JsonLdEntity & {
  cuisines: ShopCuisine[];
};

/**
 * A shop as the home screen sees it: one of the shops behind a filter,
 * regardless of the delivery address — the collections give an overview of
 * what is on offer, not of what delivers to the address the customer picked.
 * The restaurants list screen shows the address-filtered shops from
 * `state.checkout` instead.
 */
export type Shop = JsonLdEntity & {
  name: string;
};

/**
 * A shop's next delivery and collection slots, as served by
 * `GET /api/restaurants/{id}/timing`. It is fetched per shop, lazily, because
 * computing it for a whole list at once proved too slow server side.
 */
export type RestaurantTiming = {
  delivery: { range?: [string, string]; diff?: string } | null;
  collection: { range?: [string, string]; diff?: string } | null;
};
