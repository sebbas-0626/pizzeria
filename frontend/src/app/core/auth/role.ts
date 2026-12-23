/** Etiqueta en español para el rol que llega en el token (acepta los nombres v1 y v2). */
export function roleLabel(role: string | null | undefined): string {
  switch (role) {
    case 'CUSTOMER':
    case 'CLIENTE':
      return 'Cliente';
    case 'EMPLOYEE':
      return 'Personal';
    case 'ADMIN':
      return 'Administrador';
    default:
      return 'Cliente';
  }
}
