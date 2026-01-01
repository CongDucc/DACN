import connectDB from '../../db/mongodb';
import User, { IUser } from '@/server/models/user.model';

export interface UserFilters {
  page?: number;
  limit?: number;
  search?: string;
  roleID?: number;
  isActive?: boolean;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface PaginatedResult<T> {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

class UserRepository {
  /**
   * Get all users with filters and pagination
   */
  async findAll(filters: UserFilters): Promise<PaginatedResult<IUser>> {
    await connectDB();

    const {
      page = 1,
      limit = 20,
      search,
      roleID,
      isActive,
      sortBy = 'createdAt',
      sortOrder = 'desc',
    } = filters;

    // Build query
    const query: any = {};

    if (search) {
      query.$or = [
        { username: { $regex: search, $options: 'i' } },
        { fullName: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
      ];
    }

    if (roleID !== undefined) {
      query.roleID = roleID;
    }

    if (isActive !== undefined) {
      query.isActive = isActive;
    }

    const skip = (page - 1) * limit;
    const sortOptions: any = { [sortBy]: sortOrder === 'asc' ? 1 : -1 };

    const [data, total] = await Promise.all([
      User.find(query)
        .select('-password') // Don't return password
        .sort(sortOptions)
        .skip(skip)
        .limit(limit)
        .lean(),
      User.countDocuments(query),
    ]);

    return {
      data: data as any,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Find user by ID
   */
  async findById(userID: number): Promise<IUser | null> {
    await connectDB();
    return User.findOne({ userID }).select('-password').lean() as any;
  }

  /**
   * Find user by username
   */
  async findByUsername(username: string): Promise<IUser | null> {
    await connectDB();
    return User.findOne({ username }).lean() as any;
  }

  /**
   * Find user by email
   */
  async findByEmail(email: string): Promise<IUser | null> {
    await connectDB();
    return User.findOne({ email }).lean() as any;
  }

  /**
   * Create new user
   */
  async create(data: Partial<IUser>): Promise<IUser> {
    await connectDB();
    const user = new User(data);
    await user.save();
    const created = await User.findOne({ userID: user.userID })
      .select('-password')
      .lean();
    return created as any;
  }

  /**
   * Update user
   */
  async update(userID: number, data: Partial<IUser>): Promise<IUser | null> {
    await connectDB();
    
    // Don't allow updating password through this method
    const { password, ...updateData } = data as any;

    const updated = await User.findOneAndUpdate(
      { userID },
      { $set: updateData },
      { new: true, runValidators: true }
    )
      .select('-password')
      .lean();

    return updated as any;
  }

  /**
   * Update password
   */
  async updatePassword(userID: number, newPassword: string): Promise<boolean> {
    await connectDB();
    const user = await User.findOne({ userID });
    if (!user) return false;

    user.password = newPassword; // Will be hashed by pre-save hook
    await user.save();
    return true;
  }

  /**
   * Delete user (soft delete - set isActive to false)
   */
  async softDelete(userID: number): Promise<boolean> {
    await connectDB();
    const result = await User.updateOne({ userID }, { isActive: false });
    return result.modifiedCount > 0;
  }

  /**
   * Delete user (hard delete - remove from database)
   */
  async delete(userID: number): Promise<boolean> {
    await connectDB();
    const result = await User.deleteOne({ userID });
    return result.deletedCount > 0;
  }

  /**
   * Get user stats by role
   */
  async getStatsByRole(): Promise<any> {
    await connectDB();
    const stats = await User.aggregate([
      {
        $group: {
          _id: '$roleID',
          count: { $sum: 1 },
          active: {
            $sum: { $cond: ['$isActive', 1, 0] },
          },
        },
      },
      {
        $project: {
          roleID: '$_id',
          count: 1,
          active: 1,
          _id: 0,
        },
      },
    ]);

    return stats;
  }
}

export const userRepository = new UserRepository();
