export const regexSnowflake = /^\d{16,21}\d+$/;
// https://www.freecodecamp.org/news/how-to-use-regex-to-match-emoji-including-discord-emotes/
export const regexEmoji = /^:.+?:$|^<a?:.+?:\d{16,21}>$|^\p{Extended_Pictographic}$/u;
// https://stackoverflow.com/a/1636354
export const regexHexColor = /^#(?:[0-9a-fA-F]{3}){1,2}$/;
// eslint-disable-next-line prettier/prettier
export const regexURL =
  /^https?:\/\/(www\.)?[-a-zA-Z0-9@:%._+~#=]{1,256}\.[a-zA-Z0-9()]{1,6}\b([-a-zA-Z0-9()@:%_+.~#?&//=]*)$/i;
export const regexChunkN = (step: number) => new RegExp(`.{1,${step}}`, "g");
