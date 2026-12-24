
const USERS_KEY = 'store_users'
const CURRENT_USER_KEY = 'store_current_user'
const PENDING_USER_KEY = 'store_pending_user'
const RESET_EMAIL_KEY = 'store_reset_email'

export function getUsers() {
  return JSON.parse(localStorage.getItem(USERS_KEY) || '[]')
}

export function saveUsers(users) {
  localStorage.setItem(USERS_KEY, JSON.stringify(users))
}

export function getCurrentUser() {
  const email = localStorage.getItem(CURRENT_USER_KEY)
  return getUsers().find(user => user.email === email) || null
}

export function setCurrentUser(email) {
  localStorage.setItem(CURRENT_USER_KEY, email)
}

export function logoutUser() {
  localStorage.removeItem(CURRENT_USER_KEY)
}

export function updateUser(email, updates) {
  const users = getUsers()
  const index = users.findIndex(user => user.email === email)

  if (index === -1) return false

  users[index] = { ...users[index], ...updates }
  saveUsers(users)
  return true
}

export function setPendingUser(user) {
  localStorage.setItem(PENDING_USER_KEY, JSON.stringify(user))
}

export function getPendingUser() {
  return JSON.parse(localStorage.getItem(PENDING_USER_KEY) || 'null')
}

export function clearPendingUser() {
  localStorage.removeItem(PENDING_USER_KEY)
}

export function setResetEmail(email) {
  localStorage.setItem(RESET_EMAIL_KEY, email)
}

export function getResetEmail() {
  return localStorage.getItem(RESET_EMAIL_KEY)
}

export function clearResetEmail() {
  localStorage.removeItem(RESET_EMAIL_KEY)
}
