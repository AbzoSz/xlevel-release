/** For t.rich: a phone number or code inside translated text stays left to right, also in Arabic (`<ltr>{phone}</ltr>`). */
export const ltr = (chunks: React.ReactNode) => <bdi dir="ltr">{chunks}</bdi>;
