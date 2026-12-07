// One list controls everything: what each role may do, which menu items show,
// and the permission table on the Users page. To change a role's access, edit `roles` here.
export const ROLES = ['ADMIN', 'OFFICER', 'RESPONDER', 'RESIDENT']
export const ROLE_LABELS = { ADMIN: 'Admin', OFFICER: 'Officer', RESPONDER: 'Responder', RESIDENT: 'Resident' }

const ALL = ['ADMIN', 'OFFICER', 'RESPONDER', 'RESIDENT']

export const PERMISSIONS = [
  { key: 'viewAlerts',           label: 'View disaster alerts',                 roles: ALL },
  { key: 'useMap',               label: 'Use the evacuation map',               roles: ALL },
  { key: 'viewContacts',         label: 'View emergency contacts',              roles: ALL },
  { key: 'submitReport',         label: 'Submit hazard reports',                roles: ['ADMIN', 'RESIDENT'] },
  { key: 'trackOwnIncidents',    label: 'Track own submitted incidents',        roles: ['ADMIN', 'RESIDENT'] },
  { key: 'viewAllIncidents',     label: 'Review all submitted reports',         roles: ['ADMIN', 'OFFICER'] },
  { key: 'viewAssignedIncidents',label: 'View assigned incidents',              roles: ['ADMIN', 'RESPONDER'] },
  { key: 'viewResponders',       label: 'See responder locations',              roles: ['ADMIN', 'OFFICER', 'RESPONDER'] },
  { key: 'verifyIncident',       label: 'Verify incidents',                     roles: ['ADMIN', 'OFFICER'] },
  { key: 'assignResponder',      label: 'Assign responders',                    roles: ['ADMIN', 'OFFICER'] },
  { key: 'updateResponseStatus', label: 'Update response status',               roles: ['ADMIN', 'OFFICER', 'RESPONDER'] },
  { key: 'updateAvailability',   label: 'Update responder availability',        roles: ['ADMIN', 'RESPONDER'] },
  { key: 'viewInstructions',     label: 'View emergency instructions',          roles: ['ADMIN', 'OFFICER', 'RESPONDER'] },
  { key: 'updateAlerts',         label: 'Update disaster alert level',          roles: ['ADMIN', 'OFFICER'] },
  { key: 'publishBroadcast',     label: 'Create and publish broadcasts',        roles: ['ADMIN', 'OFFICER'] },
  { key: 'manageBroadcasts',     label: 'Delete broadcasts',                    roles: ['ADMIN'] },
  { key: 'monitorShelters',      label: 'Monitor evacuation centers',           roles: ['ADMIN', 'OFFICER'] },
  { key: 'manageShelters',       label: 'Manage evacuation centers',            roles: ['ADMIN'] },
  { key: 'manageUsers',          label: 'Manage user accounts',                 roles: ['ADMIN'] },
  { key: 'viewStats',            label: 'View system statistics',               roles: ['ADMIN', 'OFFICER'] },
  { key: 'resetDemoData',        label: 'Reset demo data',                      roles: ['ADMIN'] },
]

export function can(role, key) {
  const p = PERMISSIONS.find((x) => x.key === key)
  return !!p && p.roles.includes(role)
}
