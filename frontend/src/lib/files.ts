const EXTENSIONS = ['jpg', 'jpeg', 'png', 'pdf']
const MAX_BYTES = 5 * 1024 * 1024

export const ACCEPTED_FILES = EXTENSIONS.map((name) => `.${name}`).join(',')

/** Returns why a file can't be attached, or an empty string when it can. */
export function fileError(file: File) {
  const extension = file.name.split('.').at(-1)?.toLowerCase() ?? ''
  if (!EXTENSIONS.includes(extension))
    return `${file.name} isn’t a JPG, JPEG, PNG or PDF file.`
  if (file.size > MAX_BYTES) return `${file.name} is larger than 5 MB.`
  return ''
}
