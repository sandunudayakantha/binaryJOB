export class ApiResponse {
  constructor({ data = null, message = 'OK', meta = null }) {
    this.success = true;
    this.data = data;
    this.message = message;
    if (meta) this.meta = meta;
  }
}
