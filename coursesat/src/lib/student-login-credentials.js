const STUDENT_LOGIN_URL = "https://courseenglish.com/login";

/** Text block shown/copied after staff creates a student login. */
export function formatStudentLoginCredentials({ phone, password, loginUrl = STUDENT_LOGIN_URL }) {
  return `Login: ${loginUrl}\nPhone: ${phone}\nPassword: ${password}`;
}

/** Random 8-char password with letters + numbers (no ambiguous chars). */
export function generateStudentPassword(length = 8) {
  const letters = "abcdefghijkmnopqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ";
  const numbers = "23456789";
  const all = letters + numbers;
  const chars = [
    letters[Math.floor(Math.random() * letters.length)],
    numbers[Math.floor(Math.random() * numbers.length)],
  ];
  while (chars.length < length) {
    chars.push(all[Math.floor(Math.random() * all.length)]);
  }
  for (let i = chars.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = chars[i];
    chars[i] = chars[j];
    chars[j] = tmp;
  }
  return chars.join("");
}

export { STUDENT_LOGIN_URL };
