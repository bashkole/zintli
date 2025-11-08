import { Request, Response, NextFunction } from 'express';
import { Prisma } from '@prisma/client';
import { prisma } from '@/config/database';
import { CustomError } from '@/api/middleware/errorHandler';
import { logger } from '@/utils/logger';

export const locationController = {
  async createLocation(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = (req as any).user?.userId;
      const organizationId = (req as any).user?.organizationId;

      if (!userId || !organizationId) {
        throw new CustomError('User not authenticated', 401);
      }

      const { name, address, city, country, postalCode } = req.body;

      if (!name || !address || !city || !country) {
        throw new CustomError('Name, address, city, and country are required', 400);
      }

      const location = await prisma.location.create({
        data: {
          name,
          address: {
            street: address,
            city,
            country,
            postalCode: postalCode || null,
          },
          organizationId,
          createdBy: userId,
        },
      });

      logger.info('Location created successfully', { 
        locationId: location.id, 
        name: location.name,
        createdBy: userId 
      });

      res.status(201).json({
        success: true,
        message: 'Location created successfully',
        data: { location }
      });
    } catch (error) {
      next(error);
    }
  },

  async getUserLocations(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = (req as any).user?.userId;

      if (!userId) {
        throw new CustomError('User not authenticated', 401);
      }

      // Get user's assigned locations
      const userLocations = await prisma.userLocationAssignment.findMany({
        where: {
          userId,
          isActive: true,
        },
        include: {
          location: {
            include: {
              organization: {
                select: {
                  id: true,
                  name: true,
                },
              },
            },
          },
        },
        orderBy: {
          assignedAt: 'desc',
        },
      });

      const locations = userLocations.map(assignment => ({
        ...assignment.location,
        assignedAt: assignment.assignedAt,
      }));

      res.json({
        success: true,
        data: { locations },
      });
    } catch (error) {
      next(error);
    }
  },

  async getLocationById(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const userId = (req as any).user?.userId;

      if (!userId) {
        throw new CustomError('User not authenticated', 401);
      }

      // Verify user has access to location
      const userAssignment = await prisma.userLocationAssignment.findFirst({
        where: {
          userId,
          locationId: id,
          isActive: true,
        },
      });

      if (!userAssignment) {
        throw new CustomError('Access denied to location', 403);
      }

      const location = await prisma.location.findUnique({
        where: { id },
        include: {
          organization: {
            select: {
              id: true,
              name: true,
            },
          },
          _count: {
            select: {
              userAssignments: true,
              recipes: true,
            },
          },
        },
      });

      if (!location) {
        throw new CustomError('Location not found', 404);
      }

      res.json({
        success: true,
        data: { location },
      });
    } catch (error) {
      next(error);
    }
  },

  async updateLocation(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const userId = (req as any).user?.userId;
      const { name, description, address, settings } = req.body;

      if (!userId) {
        throw new CustomError('User not authenticated', 401);
      }

      // Verify user has permission to update location
      const user = await prisma.user.findUnique({
        where: { id: userId },
        include: {
          role: true,
          locationAssignments: {
            where: {
              locationId: id,
              isActive: true,
            },
          },
        },
      });

      if (!user) {
        throw new CustomError('User not found', 404);
      }

      // Check if user has permission (admin roles or location manager)
      const hasPermission = ['super_admin', 'organization_admin', 'operations_manager'].includes(user.role.name) ||
        (user.role.name === 'location_manager' && user.locationAssignments.length > 0);

      if (!hasPermission) {
        throw new CustomError('Insufficient permissions to update location', 403);
      }

      // Check if new name conflicts with existing location in same organization
      if (name) {
        const location = await prisma.location.findUnique({
          where: { id },
          select: { organizationId: true },
        });

        if (location) {
          const existingLocation = await prisma.location.findFirst({
            where: {
              name,
              organizationId: location.organizationId,
              id: { not: id },
            },
          });

          if (existingLocation) {
            throw new CustomError('Location name already exists in organization', 409);
          }
        }
      }

      const updatedLocation = await prisma.location.update({
        where: { id },
        data: {
          ...(name && { name }),
          ...(description !== undefined && { description }),
          ...(address && { address }),
          ...(settings && { settings }),
        },
        include: {
          organization: {
            select: {
              id: true,
              name: true,
            },
          },
        },
      });

      logger.info('Location updated successfully', { 
        locationId: updatedLocation.id, 
        updatedBy: userId 
      });

      res.json({
        success: true,
        message: 'Location updated successfully',
        data: { location: updatedLocation },
      });
    } catch (error) {
      next(error);
    }
  },

  async getLocationUsers(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const userId = (req as any).user?.userId;

      if (!userId) {
        throw new CustomError('User not authenticated', 401);
      }

      // Verify user has access to location
      const userAssignment = await prisma.userLocationAssignment.findFirst({
        where: {
          userId,
          locationId: id,
          isActive: true,
        },
      });

      if (!userAssignment) {
        throw new CustomError('Access denied to location', 403);
      }

      const locationUsers = await prisma.userLocationAssignment.findMany({
        where: {
          locationId: id,
          isActive: true,
        },
        include: {
          user: {
            select: {
              id: true,
              email: true,
              firstName: true,
              lastName: true,
              isActive: true,
              role: {
                select: {
                  id: true,
                  name: true,
                  description: true,
                },
              },
            },
          },
        },
        orderBy: {
          assignedAt: 'desc',
        },
      });

      const users = locationUsers.map(assignment => ({
        ...assignment.user,
        assignedAt: assignment.assignedAt,
      }));

      res.json({
        success: true,
        data: { users },
      });
    } catch (error) {
      next(error);
    }
  },

  async assignUserToLocation(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const userId = (req as any).user?.userId;
      const { userId: targetUserId } = req.body;

      if (!userId) {
        throw new CustomError('User not authenticated', 401);
      }

      // Verify requesting user has permission to assign users
      const requestingUser = await prisma.user.findUnique({
        where: { id: userId },
        include: {
          role: true,
          locationAssignments: {
            where: {
              locationId: id,
              isActive: true,
            },
          },
        },
      });

      if (!requestingUser) {
        throw new CustomError('User not found', 404);
      }

      // Check if user has permission (admin roles or location manager for this location)
      const hasPermission = ['super_admin', 'organization_admin', 'operations_manager'].includes(requestingUser.role.name) ||
        (requestingUser.role.name === 'location_manager' && requestingUser.locationAssignments.length > 0);

      if (!hasPermission) {
        throw new CustomError('Insufficient permissions to assign users to location', 403);
      }

      // Verify target user exists and belongs to same organization
      const targetUser = await prisma.user.findUnique({
        where: { id: targetUserId },
        include: {
          organization: true,
        },
      });

      if (!targetUser) {
        throw new CustomError('Target user not found', 404);
      }

      // Verify both users belong to same organization
      if (requestingUser.organizationId !== targetUser.organizationId) {
        throw new CustomError('Cannot assign user from different organization', 403);
      }

      // Check if assignment already exists
      const existingAssignment = await prisma.userLocationAssignment.findFirst({
        where: {
          userId: targetUserId,
          locationId: id,
        },
      });

      if (existingAssignment) {
        if (existingAssignment.isActive) {
          throw new CustomError('User already assigned to location', 409);
        } else {
          // Reactivate existing assignment
          const assignment = await prisma.userLocationAssignment.update({
            where: { id: existingAssignment.id },
            data: {
              isActive: true,
              assignedAt: new Date(),
              assignedBy: userId,
            },
            include: {
              user: {
                select: {
                  id: true,
                  email: true,
                  firstName: true,
                  lastName: true,
                },
              },
            },
          });

          logger.info('User reassigned to location', { 
            userId: targetUserId, 
            locationId: id, 
            assignedBy: userId 
          });

          return res.status(200).json({
            success: true,
            message: 'User reassigned to location successfully',
            data: { assignment },
          });
        }
      }

      // Create new assignment
      const assignment = await prisma.userLocationAssignment.create({
        data: {
          userId: targetUserId,
          locationId: id,
          assignedBy: userId,
        },
        include: {
          user: {
            select: {
              id: true,
              email: true,
              firstName: true,
              lastName: true,
            },
          },
        },
      });

      logger.info('User assigned to location', { 
        userId: targetUserId, 
        locationId: id, 
        assignedBy: userId 
      });

      res.status(201).json({
        success: true,
        message: 'User assigned to location successfully',
        data: { assignment },
      });
    } catch (error) {
      next(error);
    }
  },

  async removeUserFromLocation(req: Request, res: Response, next: NextFunction) {
    try {
      const { id, userId: targetUserId } = req.params;
      const userId = (req as any).user?.userId;

      if (!userId) {
        throw new CustomError('User not authenticated', 401);
      }

      // Verify requesting user has permission to remove users
      const requestingUser = await prisma.user.findUnique({
        where: { id: userId },
        include: {
          role: true,
          locationAssignments: {
            where: {
              locationId: id,
              isActive: true,
            },
          },
        },
      });

      if (!requestingUser) {
        throw new CustomError('User not found', 404);
      }

      // Check if user has permission (admin roles or location manager for this location)
      const hasPermission = ['super_admin', 'organization_admin', 'operations_manager'].includes(requestingUser.role.name) ||
        (requestingUser.role.name === 'location_manager' && requestingUser.locationAssignments.length > 0);

      if (!hasPermission) {
        throw new CustomError('Insufficient permissions to remove users from location', 403);
      }

      // Find and deactivate assignment
      const assignment = await prisma.userLocationAssignment.findFirst({
        where: {
          userId: targetUserId,
          locationId: id,
          isActive: true,
        },
      });

      if (!assignment) {
        throw new CustomError('User assignment not found', 404);
      }

      await prisma.userLocationAssignment.update({
        where: { id: assignment.id },
        data: { isActive: false },
      });

      logger.info('User removed from location', { 
        userId: targetUserId, 
        locationId: id, 
        removedBy: userId 
      });

      res.json({
        success: true,
        message: 'User removed from location successfully',
      });
    } catch (error) {
      next(error);
    }
  },

  async switchToLocation(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const userId = (req as any).user?.userId;

      if (!userId) {
        throw new CustomError('User not authenticated', 401);
      }

      // Verify user has access to location
      const userAssignment = await prisma.userLocationAssignment.findFirst({
        where: {
          userId,
          locationId: id,
          isActive: true,
        },
        include: {
          location: {
            include: {
              organization: {
                select: {
                  id: true,
                  name: true,
                },
              },
            },
          },
        },
      });

      if (!userAssignment) {
        throw new CustomError('User not assigned to location', 403);
      }

      // Update user's last accessed location (could be stored in session or user profile)
      // For now, we'll just return the location context
      const locationContext = {
        locationId: userAssignment.location.id,
        locationName: userAssignment.location.name,
        organizationId: userAssignment.location.organization.id,
        organizationName: userAssignment.location.organization.name,
        switchedAt: new Date(),
      };

      logger.info('User switched to location context', { 
        userId, 
        locationId: id 
      });

      res.json({
        success: true,
        message: 'Location context switched successfully',
        data: { locationContext },
      });
    } catch (error) {
      next(error);
    }
  },
};

type AuthenticatedUser = {
  userId: string;
  role: string;
  organizationId?: string | null;
};

type LocationWithOrganization = Prisma.LocationGetPayload<{
  include: {
    organization: {
      select: {
        id: true;
        name: true;
      };
    };
  };
}>;

const parseBoolean = (input: unknown): boolean | undefined => {
  if (input === undefined || input === null) {
    return undefined;
  }

  if (typeof input === 'boolean') {
    return input;
  }

  if (typeof input === 'number') {
    return input !== 0;
  }

  if (typeof input === 'string') {
    const normalized = input.trim().toLowerCase();
    if (['true', '1', 'yes', 'y', 'active'].includes(normalized)) {
      return true;
    }
    if (['false', '0', 'no', 'n', 'inactive'].includes(normalized)) {
      return false;
    }
  }

  return undefined;
};

const normalizeString = (input: unknown): string | undefined => (typeof input === 'string' ? input.trim() : undefined);

const getValueFromObject = (source: unknown, candidateKeys: string[]): unknown => {
  if (!source || typeof source !== 'object') {
    return undefined;
  }

  const typedSource = source as Record<string, unknown>;
  const normalizedLookup = new Map<string, { key: string; value: unknown }>();

  Object.entries(typedSource).forEach(([key, value]) => {
    normalizedLookup.set(key.toLowerCase(), { key, value });
  });

  for (const candidate of candidateKeys) {
    if (candidate in typedSource) {
      return typedSource[candidate];
    }

    const normalized = normalizedLookup.get(candidate.toLowerCase());
    if (normalized) {
      return normalized.value;
    }
  }

  return undefined;
};

const extractAddressPayload = (payload: Record<string, any>) => {
  const street =
    normalizeString(payload.address) ??
    normalizeString(payload.address_line1) ??
    normalizeString(payload.street) ??
    normalizeString(payload.street_address);
  const addressLine1 =
    normalizeString(payload.address_line1) ??
    normalizeString(payload.street) ??
    normalizeString(payload.street_address);
  const addressLine2 =
    normalizeString(payload.address_line2) ??
    normalizeString(payload.suite) ??
    normalizeString(payload.unit);
  const city =
    normalizeString(payload.city) ??
    normalizeString(payload.town) ??
    normalizeString(payload.locality);
  const country =
    normalizeString(payload.country) ??
    normalizeString(payload.country_name) ??
    normalizeString(payload.countryCode) ??
    normalizeString(payload.country_code);
  const countryCode =
    normalizeString(payload.country_code) ??
    normalizeString(payload.countryCode) ??
    normalizeString(payload.iso_code) ??
    normalizeString(payload.isoCode);
  const region =
    normalizeString(payload.region) ??
    normalizeString(payload.state) ??
    normalizeString(payload.region_name) ??
    normalizeString(payload.state_name);
  const regionCode =
    normalizeString(payload.region_code) ??
    normalizeString(payload.regionCode) ??
    normalizeString(payload.state_code) ??
    normalizeString(payload.stateCode);
  const postalCode =
    normalizeString(payload.postal_code) ??
    normalizeString(payload.postalCode) ??
    normalizeString(payload.zip) ??
    normalizeString(payload.zip_code) ??
    normalizeString(payload.zipCode);

  const addressObj: Record<string, any> = {};

  if (street !== undefined) {
    addressObj.street = street;
  }
  if (addressLine1 !== undefined) {
    addressObj.addressLine1 = addressLine1;
  }
  if (addressLine2 !== undefined) {
    addressObj.addressLine2 = addressLine2;
  }
  if (city !== undefined) {
    addressObj.city = city;
  }
  if (country !== undefined) {
    addressObj.country = country;
  }
  if (countryCode !== undefined) {
    addressObj.countryCode = countryCode;
  }
  if (region !== undefined) {
    addressObj.region = region;
  }
  if (regionCode !== undefined) {
    addressObj.regionCode = regionCode;
    addressObj.stateCode = regionCode;
  }
  if (payload.state !== undefined) {
    const stateValue = normalizeString(payload.state);
    if (stateValue !== undefined) {
      addressObj.state = stateValue;
    }
  }
  if (postalCode !== undefined) {
    addressObj.postalCode = postalCode;
  }

  return addressObj;
};

const extractSettingsPayload = (payload: Record<string, any>) => {
  const taxRegion = payload.tax_region ?? payload.taxRegion;
  const vatRate = payload.vat_rate ?? payload.vatRate;
  const timezone = payload.timezone;
  const currency = payload.currency;

  const settings: Record<string, any> = {};

  if (taxRegion !== undefined && taxRegion !== null) {
    settings.taxRegion = taxRegion;
  }

  if (vatRate !== undefined && vatRate !== null && vatRate !== '') {
    const parsedVat =
      typeof vatRate === 'number'
        ? vatRate
        : typeof vatRate === 'string'
          ? Number.parseFloat(vatRate)
          : undefined;
    if (!Number.isNaN(parsedVat as number) && parsedVat !== undefined) {
      settings.vatRate = parsedVat;
    }
  }

  if (timezone !== undefined) {
    settings.timezone = timezone;
  }

  if (currency !== undefined) {
    settings.currency = currency;
  }

  return settings;
};

const buildAddressPayload = (payload: Record<string, any>) => {
  const cleaned: Record<string, any> = {};

  Object.entries(payload).forEach(([key, value]) => {
    if (value === undefined || value === null) {
      return;
    }

    if (typeof value === 'string') {
      const trimmed = value.trim();
      if (trimmed.length === 0) {
        return;
      }
      cleaned[key] = trimmed;
      return;
    }

    cleaned[key] = value;
  });

  if (cleaned.street === undefined && typeof cleaned.addressLine1 === 'string') {
    cleaned.street = cleaned.addressLine1;
  }

  if (cleaned.country === undefined && typeof cleaned.countryCode === 'string') {
    cleaned.country = cleaned.countryCode;
  }

  if (cleaned.region === undefined && typeof cleaned.regionCode === 'string') {
    cleaned.region = cleaned.regionCode;
  }

  if (cleaned.state === undefined && typeof cleaned.stateCode === 'string') {
    cleaned.state = cleaned.stateCode;
  }

  return cleaned;
};

const ensureOrganizationAccess = (user: AuthenticatedUser, organizationId: string) => {
  if (user.role === 'super_admin') {
    return;
  }

  if (!user.organizationId || user.organizationId !== organizationId) {
    throw new CustomError('Access denied for target organization', 403);
  }
};

const formatSiteResponse = (location: LocationWithOrganization) => {
  const address = (location.address ?? {}) as Record<string, any>;
  const settings = (location.settings ?? {}) as Record<string, any>;

  const rawAddressCandidate =
    (getValueFromObject(address, ['address', 'formattedAddress', 'formatted', 'raw', 'line1']) as
      | string
      | undefined) ??
    (getValueFromObject(address, ['street', 'addressLine1']) as string | undefined) ??
    '';

  let parsedStreet: string | undefined;
  let parsedCity: string | undefined;
  let parsedPostal: string | undefined;

  if (rawAddressCandidate) {
    const normalised = rawAddressCandidate.replace(/\s+,/g, ',').replace(/,\s+/g, ',').trim();
    const parts = normalised
      .split(',')
      .map((part) => part.trim())
      .filter((part) => part.length > 0);

    if (parts.length > 0) {
      parsedStreet = parts[0];
    }

    if (parts.length >= 3) {
      parsedCity = parts[parts.length - 2];
      parsedPostal = parts[parts.length - 1];
    } else if (parts.length === 2) {
      parsedCity = parts[1];
    }
  }

  const addressLine1 =
    (getValueFromObject(address, ['addressLine1', 'street']) as string | undefined) ??
    parsedStreet ??
    rawAddressCandidate;
  const addressLine2 = (getValueFromObject(address, ['addressLine2', 'suite', 'unit']) as
    | string
    | undefined) ?? '';
  const city =
    (getValueFromObject(address, ['city', 'town', 'locality']) as string | undefined) ??
    (parsedCity ?? '');
  const countryValue =
    (getValueFromObject(address, ['country', 'countryName']) as string | undefined) ??
    (getValueFromObject(address, ['countryCode', 'country_code']) as string | undefined) ??
    '';
  const countryCodeValue =
    (getValueFromObject(address, ['countryCode', 'country_code', 'isoCode', 'iso_code']) as
      | string
      | undefined) ??
    (countryValue && countryValue.length === 2 ? countryValue : '');
  const regionValue =
    (getValueFromObject(address, ['region', 'state', 'regionName', 'stateName']) as string | undefined) ??
    (getValueFromObject(address, ['regionCode', 'stateCode', 'region_code', 'state_code']) as
      | string
      | undefined) ??
    '';
  const regionCodeValue =
    (getValueFromObject(address, ['regionCode', 'stateCode', 'region_code', 'state_code']) as
      | string
      | undefined) ??
    '';
  const stateValue =
    (getValueFromObject(address, ['state', 'stateName']) as string | undefined) ??
    (regionValue || regionCodeValue);
  const postalCodeValue =
    (getValueFromObject(address, ['postalCode', 'postal_code', 'zip', 'zip_code', 'zipCode']) as
      | string
      | undefined) ??
    (parsedPostal ?? '');

  const formatted = {
    id: location.id,
    name: location.name,
    organization: location.organizationId,
    organization_name: location.organization?.name ?? null,
    address: addressLine1 ?? '',
    address_line1: addressLine1 ?? '',
    address_line2: addressLine2,
    city,
    country: countryValue,
    country_code: countryCodeValue ? countryCodeValue.toUpperCase() : '',
    region: regionValue,
    region_code: regionCodeValue ? regionCodeValue.toUpperCase() : '',
    state: stateValue,
    postal_code: postalCodeValue,
    tax_region: settings.taxRegion ?? null,
    vat_rate: settings.vatRate ?? null,
    timezone: settings.timezone ?? null,
    currency: settings.currency ?? null,
    is_active: location.isActive,
    active: location.isActive,
    created_at: location.createdAt instanceof Date ? location.createdAt.toISOString() : location.createdAt,
    updated_at: location.updatedAt instanceof Date ? location.updatedAt.toISOString() : location.updatedAt,
  };

  return formatted;
};

const buildPaginationUrl = (req: Request, page: number, pageSize: number) => {
  const host = req.get('host');
  if (!host) {
    return null;
  }

  const query = new URLSearchParams();
  Object.entries(req.query ?? {}).forEach(([key, value]) => {
    if (Array.isArray(value)) {
      value.forEach((entry) => query.append(key, String(entry)));
    } else if (value !== undefined && value !== null) {
      query.set(key, String(value));
    }
  });

  query.set('page', String(page));
  query.set('page_size', String(pageSize));

  const basePath = `${req.protocol}://${host}${req.baseUrl}${req.path}`.replace(/\/+$/, '/');
  return `${basePath}?${query.toString()}`;
};

const getSiteByIdInternal = async (id: string) => {
  return prisma.location.findUnique({
    where: { id },
    include: {
      organization: {
        select: {
          id: true,
          name: true,
        },
      },
    },
  });
};

const buildOrganizationFilter = (user: AuthenticatedUser, requestedOrg?: string) => {
  if (requestedOrg) {
    ensureOrganizationAccess(user, requestedOrg);
    return requestedOrg;
  }

  if (user.role === 'super_admin') {
    return undefined;
  }

  if (!user.organizationId) {
    throw new CustomError('User is not assigned to an organization', 403);
  }

  return user.organizationId;
};

export const legacySiteController = {
  async listSites(req: Request, res: Response, next: NextFunction) {
    try {
      const authUser = (req as any).user as AuthenticatedUser | undefined;

      if (!authUser?.userId) {
        throw new CustomError('User not authenticated', 401);
      }

      const query = req.query as Record<string, string | undefined>;
      const pageNumber = Math.max(Number.parseInt(query.page ?? '1', 10) || 1, 1);
      const pageSizeRaw = Number.parseInt(query.page_size ?? query.pageSize ?? '20', 10);
      const pageSize = Math.min(Math.max(pageSizeRaw || 20, 1), 100);
      const skip = (pageNumber - 1) * pageSize;

      const organizationId = buildOrganizationFilter(authUser, query.organization ?? query.organization_id);
      const search = query.search?.trim();
      const countryFilter = query.country?.trim();
      const regionFilter = query.region?.trim() ?? query.state?.trim();
      const activeParam = parseBoolean(query.is_active ?? query.active);

      const where: Prisma.LocationWhereInput = {};

      if (organizationId) {
        where.organizationId = organizationId;
      }

      if (search) {
        where.name = {
          contains: search,
          mode: 'insensitive',
        };
      }

      if (activeParam !== undefined) {
        where.isActive = activeParam;
      }

      const jsonFilters: Prisma.LocationWhereInput[] = [];

      if (countryFilter) {
        jsonFilters.push({
          address: {
            path: ['country'],
            equals: countryFilter,
          },
        });
        jsonFilters.push({
          address: {
            path: ['country'],
            equals: countryFilter.toUpperCase(),
          },
        });
        jsonFilters.push({
          address: {
            path: ['country'],
            equals: countryFilter.toLowerCase(),
          },
        });
      }

      if (regionFilter) {
        jsonFilters.push({
          address: {
            path: ['region'],
            equals: regionFilter,
          },
        });
        jsonFilters.push({
          address: {
            path: ['state'],
            equals: regionFilter,
          },
        });
      }

      if (jsonFilters.length > 0) {
        where.AND = [...(Array.isArray(where.AND) ? where.AND : []), { OR: jsonFilters }];
      }

      const [locations, total] = await Promise.all([
        prisma.location.findMany({
          where,
          include: {
            organization: {
              select: {
                id: true,
                name: true,
              },
            },
          },
          orderBy: { createdAt: 'desc' },
          skip,
          take: pageSize,
        }),
        prisma.location.count({ where }),
      ]);

      const results = locations.map((location) => formatSiteResponse(location));

      const hasNext = skip + results.length < total;
      const nextUrl = hasNext ? buildPaginationUrl(req, pageNumber + 1, pageSize) : null;
      const previousUrl = pageNumber > 1 ? buildPaginationUrl(req, pageNumber - 1, pageSize) : null;

      res.json({
        count: total,
        next: nextUrl,
        previous: previousUrl,
        results,
      });
    } catch (error) {
      next(error);
    }
  },

  async createSite(req: Request, res: Response, next: NextFunction) {
    try {
      const authUser = (req as any).user as AuthenticatedUser | undefined;

      if (!authUser?.userId) {
        throw new CustomError('User not authenticated', 401);
      }

      const payload = req.body ?? {};
      const name = typeof payload.name === 'string' ? payload.name.trim() : '';

      if (!name) {
        throw new CustomError('Site name is required', 400);
      }

      const requestedOrganizationId =
        payload.organization ??
        payload.organization_id ??
        payload.organizationId ??
        undefined;

      const organizationId = buildOrganizationFilter(
        authUser,
        requestedOrganizationId ? String(requestedOrganizationId) : undefined
      );

      if (!organizationId) {
        throw new CustomError('Organization is required', 400);
      }

      const isActive = parseBoolean(payload.is_active ?? payload.active);
      const addressPayload = extractAddressPayload(payload);
      const settingsPayload = extractSettingsPayload(payload);

      const normalizedAddress = buildAddressPayload(addressPayload);
      const hasCity = Boolean(
        getValueFromObject(normalizedAddress, ['city', 'town', 'locality'])
      );
      const hasCountry = Boolean(
        getValueFromObject(normalizedAddress, ['country', 'countryCode', 'country_code'])
      );

      if (!hasCity || !hasCountry) {
        logger.warn('Site created without complete address details', { name, organizationId });
      }

      const legacyPayload = {
        name,
        organizationId,
        createdBy: authUser.userId,
        isActive: isActive ?? true,
        address: normalizedAddress,
        ...(Object.keys(settingsPayload).length > 0 ? { settings: settingsPayload } : {}),
      } satisfies Prisma.LocationCreateInput;

      const location = await prisma.location.create({
        data: legacyPayload,
        include: {
          organization: {
            select: {
              id: true,
              name: true,
            },
          },
        },
      });

      await prisma.userLocationAssignment.upsert({
        where: {
          userId_locationId: {
            userId: authUser.userId,
            locationId: location.id,
          },
        },
        create: {
          userId: authUser.userId,
          locationId: location.id,
          assignedBy: authUser.userId,
        },
        update: {
          isActive: true,
          assignedAt: new Date(),
          assignedBy: authUser.userId,
        },
      });

      logger.info('Legacy-compatible site created', {
        siteId: location.id,
        organizationId,
        createdBy: authUser.userId,
      });

      res.status(201).json(formatSiteResponse(location));
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        next(new CustomError('A site with this name already exists in the organization', 409));
        return;
      }

      next(error);
    }
  },

  async getSiteById(req: Request, res: Response, next: NextFunction) {
    try {
      const authUser = (req as any).user as AuthenticatedUser | undefined;
      if (!authUser?.userId) {
        throw new CustomError('User not authenticated', 401);
      }

      const { id } = req.params;
      const location = await getSiteByIdInternal(id);

      if (!location) {
        throw new CustomError('Site not found', 404);
      }

      ensureOrganizationAccess(authUser, location.organizationId);

      res.json(formatSiteResponse(location));
    } catch (error) {
      next(error);
    }
  },

  async updateSite(req: Request, res: Response, next: NextFunction) {
    try {
      const authUser = (req as any).user as AuthenticatedUser | undefined;
      if (!authUser?.userId) {
        throw new CustomError('User not authenticated', 401);
      }

      const { id } = req.params;
      const existing = await getSiteByIdInternal(id);

      if (!existing) {
        throw new CustomError('Site not found', 404);
      }

      ensureOrganizationAccess(authUser, existing.organizationId);

      const payload = req.body ?? {};
      const name = typeof payload.name === 'string' ? payload.name.trim() : '';
      if (!name) {
        throw new CustomError('Site name is required', 400);
      }

      const addressPayload = extractAddressPayload(payload);
      const settingsPayload = extractSettingsPayload(payload);
      const isActive = parseBoolean(payload.is_active ?? payload.active);

      const updateData: Prisma.LocationUpdateInput = {
        name,
        ...(isActive !== undefined ? { isActive } : {}),
      };

      if (Object.keys(addressPayload).length > 0) {
        const existingAddress = (existing.address ?? {}) as Record<string, any>;
        const mergedAddress = {
          ...existingAddress,
          ...addressPayload,
        };
        updateData.address = buildAddressPayload(mergedAddress);
      }

      if (Object.keys(settingsPayload).length > 0) {
        const existingSettings = (existing.settings ?? {}) as Record<string, any>;
        updateData.settings = {
          ...existingSettings,
          ...settingsPayload,
        };
      }

      if (payload.organization || payload.organization_id || payload.organizationId) {
        const targetOrg = String(
          payload.organization ?? payload.organization_id ?? payload.organizationId
        );
        ensureOrganizationAccess(authUser, targetOrg);
        updateData.organization = {
          connect: {
            id: targetOrg,
          },
        };
      }

      const updated = await prisma.location.update({
        where: { id },
        data: updateData,
        include: {
          organization: {
            select: {
              id: true,
              name: true,
            },
          },
        },
      });

      logger.info('Legacy-compatible site updated', {
        siteId: updated.id,
        updatedBy: authUser.userId,
      });

      res.json(formatSiteResponse(updated));
    } catch (error) {
      next(error);
    }
  },

  async partialUpdateSite(req: Request, res: Response, next: NextFunction) {
    try {
      const authUser = (req as any).user as AuthenticatedUser | undefined;
      if (!authUser?.userId) {
        throw new CustomError('User not authenticated', 401);
      }

      const { id } = req.params;
      const existing = await getSiteByIdInternal(id);

      if (!existing) {
        throw new CustomError('Site not found', 404);
      }

      ensureOrganizationAccess(authUser, existing.organizationId);

      const payload = req.body ?? {};
      const updateData: Prisma.LocationUpdateInput = {};

      if (payload.name !== undefined) {
        const name = typeof payload.name === 'string' ? payload.name.trim() : '';
        if (!name) {
          throw new CustomError('Site name cannot be empty', 400);
        }
        updateData.name = name;
      }

      const addressPayload = extractAddressPayload(payload);
      if (Object.keys(addressPayload).length > 0) {
        const existingAddress = (existing.address ?? {}) as Record<string, any>;
        const mergedAddress = {
          ...existingAddress,
          ...addressPayload,
        };
        updateData.address = buildAddressPayload(mergedAddress);
      }

      const settingsPayload = extractSettingsPayload(payload);
      if (Object.keys(settingsPayload).length > 0) {
        const existingSettings = (existing.settings ?? {}) as Record<string, any>;
        updateData.settings = {
          ...existingSettings,
          ...settingsPayload,
        };
      }

      const isActive = parseBoolean(payload.is_active ?? payload.active);
      if (isActive !== undefined) {
        updateData.isActive = isActive;
      }

      if (payload.organization || payload.organization_id || payload.organizationId) {
        const targetOrg = String(
          payload.organization ?? payload.organization_id ?? payload.organizationId
        );
        ensureOrganizationAccess(authUser, targetOrg);
        updateData.organization = {
          connect: {
            id: targetOrg,
          },
        };
      }

      const updated = await prisma.location.update({
        where: { id },
        data: updateData,
        include: {
          organization: {
            select: {
              id: true,
              name: true,
            },
          },
        },
      });

      logger.info('Legacy-compatible site partially updated', {
        siteId: updated.id,
        updatedBy: authUser.userId,
      });

      res.json(formatSiteResponse(updated));
    } catch (error) {
      next(error);
    }
  },

  async deleteSite(req: Request, res: Response, next: NextFunction) {
    try {
      const authUser = (req as any).user as AuthenticatedUser | undefined;
      if (!authUser?.userId) {
        throw new CustomError('User not authenticated', 401);
      }

      const { id } = req.params;
      const existing = await getSiteByIdInternal(id);

      if (!existing) {
        throw new CustomError('Site not found', 404);
      }

      ensureOrganizationAccess(authUser, existing.organizationId);

      await prisma.location.update({
        where: { id },
        data: {
          isActive: false,
        },
      });

      logger.info('Legacy-compatible site deactivated', {
        siteId: id,
        updatedBy: authUser.userId,
      });

      res.status(204).send();
    } catch (error) {
      next(error);
    }
  },
};
