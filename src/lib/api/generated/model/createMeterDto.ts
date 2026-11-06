import type { MeterType } from './meterType';

export interface CreateMeterDto {
  /**
   * Meter identifier or label
   * @maxLength 255
   */
  name: string;
  /**
   * Unit of measurement for readings
   * @maxLength 50
   */
  unitOfMeasure: string;
  type: MeterType;
  /** Site ID to which this meter belongs */
  siteId: string;
  /** Asset ID this meter monitors */
  assetId?: string | null;
  /** Location ID if meter monitors an area/facility instead of asset */
  locationId?: string | null;
  /**
   * Expected logging frequency (e.g. daily, weekly, monthly)
   * @maxLength 100
   */
  frequency?: string | null;
  /** Whether meter is cumulative (odometer/hours: readings cannot decrease) or gauge (temperature/pressure: readings fluctuate) */
  isCumulative?: boolean;
  /** Whether condition-based PM is enabled */
  triggerEnabled?: boolean;
  /** Value threshold or interval to trigger PM */
  triggerThreshold?: number | null;
  /** Trigger rule: every_n_units, greater_than, less_than */
  triggerCondition?: string | null;
  /** Reading value when last PM was triggered */
  lastTriggerValue?: number | null;
  /** Generated Work Order title */
  pmTitle?: string | null;
  /** Work order description / SOP */
  pmDescription?: string | null;
  /** Work order priority */
  pmPriority?: string | null;
  /** Assigned technician */
  pmAssignedToUserId?: string | null;
}
