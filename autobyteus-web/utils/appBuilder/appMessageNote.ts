type App = { name: string; folder: string }

export const withAppNote = (text: string, app: App) =>
  `${text}\n\n[App]\n- Name: ${app.name.replace(/\s+/g, ' ').trim()}\n- Folder: ${app.folder}`

export const withoutAppNote = (text: string) => text.replace(/\n\n\[App\]\n- Name: (.+)\n- Folder: (.+)$/, '')
