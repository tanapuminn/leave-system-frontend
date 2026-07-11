export type UserRole = 'teacher' | 'head_of_department' | 'vice_director' | 'director' | 'admin';

export interface User {
  id: string;
  full_name: string;
  email: string;
  role: UserRole;
  line_user_id: string | null;
}

export interface LeaveType {
  id: number;
  name: string;
}

export interface LeaveQuota {
  id: number;
  user_id: string;
  leave_type_id: number;
  year: number;
  allowed_days: number;
  used_days: number;
  leave_type?: LeaveType;
}

export interface LeaveRequest {
  id: string;
  user_id: string;
  leave_type_id: number;
  start_date: string;
  end_date: string;
  total_days: number;
  reason: string | null;
  current_step: number;
  status: 'pending' | 'approved' | 'rejected';
  approver_id: string | null;
  created_at: string;
  updated_at: string;
  user?: Pick<User, 'full_name' | 'email'>;
  leave_type?: LeaveType;
  approver?: Pick<User, 'full_name'>;
}

export interface Holiday {
  id: number;
  holiday_date: string;
  name: string;
}

export interface ApprovalAction {
  id: number;
  leave_request_id: string;
  approver_id: string;
  approval_step: number;
  action: 'approve' | 'reject';
  created_at: string;
  leave_request?: LeaveRequest;
}
