export interface AuthUserRow {
  id: number;
  username: string;
  display_name: string;
  password_hash: string;
  status: string;
  token_version: number;
  failed_login_count: number;
  locked_until: Date | null;
  must_change_password: boolean;
}

export interface SafeUser {
  id: number;
  username: string;
  displayName: string;
  mustChangePassword: boolean;
}

export interface TokenPayload {
  sub: number;
  username: string;
  tv: number;
}
