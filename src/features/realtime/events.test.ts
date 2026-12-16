import { describe, expect, it } from 'vitest'
import { parseAlert, parseLiveOccupancy } from './events'

// Payloads captured from the staging socket.
const ENTRY_ALERT = {
  ts: 1797367174486,
  eventId: '8d8a473d-28b4-4900-a256-56cc99c2f6d3',
  direction: 'entry',
  personName: "Joy O'Hara",
  severity: 'medium',
  zoneName: 'San Francisco International Airport MEDIUM Zone',
  zoneId: '935e619c-516f-43b8-9657-4f00db8e2f90',
  siteName: 'San Francisco International Airport',
  siteId: 'd72e36d3-ca6c-4051-8b16-170d220d8df9',
  personId: '8b8b62c9-ddf8-4305-a499-297f004fafb6',
}

const LIVE_OCCUPANCY = {
  ts: 1797367174487,
  siteId: 'd72e36d3-ca6c-4051-8b16-170d220d8df9',
  siteOccupancy: 122,
  zoneId: '935e619c-516f-43b8-9657-4f00db8e2f90',
  zoneOccupancy: 36,
  genderCount: { male: 68, female: 54 },
}

describe('parseAlert', () => {
  it('reads a staging entry alert', () => {
    expect(parseAlert(ENTRY_ALERT)).toEqual({
      id: ENTRY_ALERT.eventId,
      action: 'entry',
      zoneId: ENTRY_ALERT.zoneId,
      zoneName: ENTRY_ALERT.zoneName,
      siteId: ENTRY_ALERT.siteId,
      siteName: ENTRY_ALERT.siteName,
      severity: 'medium',
      personName: "Joy O'Hara",
      at: ENTRY_ALERT.ts,
    })
  })

  it('keeps venue and zone movements apart (all four directions seen on staging)', () => {
    const action = (direction: unknown) => parseAlert({ ...ENTRY_ALERT, direction })?.action
    expect(action('entry')).toBe('entry')
    expect(action('exit')).toBe('exit')
    expect(action('zone-entry')).toBe('zone-entry')
    expect(action('zone-exit')).toBe('zone-exit')
    expect(action('ZONE_EXIT')).toBe('zone-exit')
    expect(action('teleport')).toBeNull()
  })

  it('rejects non-object payloads and tolerates unknown severities', () => {
    expect(parseAlert('nope')).toBeNull()
    expect(parseAlert({ ...ENTRY_ALERT, severity: 'critical' })?.severity).toBeNull()
  })
})

describe('parseLiveOccupancy', () => {
  it('reads site occupancy, zone occupancy and the gender split', () => {
    expect(parseLiveOccupancy(LIVE_OCCUPANCY)).toEqual({
      siteId: LIVE_OCCUPANCY.siteId,
      count: 122,
      zoneId: LIVE_OCCUPANCY.zoneId,
      zoneCount: 36,
      male: 68,
      female: 54,
      at: LIVE_OCCUPANCY.ts,
    })
  })

  it('ignores events without an occupancy count', () => {
    expect(parseLiveOccupancy({ siteId: 'x' })).toBeNull()
  })
})
