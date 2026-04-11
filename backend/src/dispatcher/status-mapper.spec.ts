import { mapMasterStatusToDb, isValidDbStatus, getMasterStatusMapping } from './status-mapper';

describe('StatusMapper', () => {
  describe('mapMasterStatusToDb', () => {
    describe('Master status to DB status mapping', () => {
      it('should map pending to PENDING', () => {
        expect(mapMasterStatusToDb('pending')).toBe('PENDING');
      });

      it('should map assigned to SCHEDULED', () => {
        expect(mapMasterStatusToDb('assigned')).toBe('SCHEDULED');
      });

      it('should map running to RUNNING', () => {
        expect(mapMasterStatusToDb('running')).toBe('RUNNING');
      });

      it('should map paused to QUEUED', () => {
        expect(mapMasterStatusToDb('paused')).toBe('QUEUED');
      });

      it('should map completed to COMPLETED', () => {
        expect(mapMasterStatusToDb('completed')).toBe('COMPLETED');
      });

      it('should map failed to FAILED', () => {
        expect(mapMasterStatusToDb('failed')).toBe('FAILED');
      });

      it('should map cancelled to CANCELLED', () => {
        expect(mapMasterStatusToDb('cancelled')).toBe('CANCELLED');
      });

      it('should map expired to ERROR', () => {
        expect(mapMasterStatusToDb('expired')).toBe('ERROR');
      });
    });

    describe('Case insensitive handling', () => {
      it('should handle uppercase input', () => {
        expect(mapMasterStatusToDb('RUNNING')).toBe('RUNNING');
        expect(mapMasterStatusToDb('COMPLETED')).toBe('COMPLETED');
        expect(mapMasterStatusToDb('FAILED')).toBe('FAILED');
      });

      it('should handle mixed case input', () => {
        expect(mapMasterStatusToDb('Running')).toBe('RUNNING');
        expect(mapMasterStatusToDb('Completed')).toBe('COMPLETED');
        expect(mapMasterStatusToDb('Failed')).toBe('FAILED');
      });
    });

    describe('DB status passthrough', () => {
      it('should pass through valid DB status', () => {
        expect(mapMasterStatusToDb('CREATED')).toBe('CREATED');
        expect(mapMasterStatusToDb('PENDING')).toBe('PENDING');
        expect(mapMasterStatusToDb('QUEUED')).toBe('QUEUED');
        expect(mapMasterStatusToDb('SCHEDULED')).toBe('SCHEDULED');
        expect(mapMasterStatusToDb('RUNNING')).toBe('RUNNING');
        expect(mapMasterStatusToDb('TERMINATED')).toBe('TERMINATED');
        expect(mapMasterStatusToDb('COMPLETED')).toBe('COMPLETED');
        expect(mapMasterStatusToDb('FAILED')).toBe('FAILED');
        expect(mapMasterStatusToDb('CANCELLED')).toBe('CANCELLED');
        expect(mapMasterStatusToDb('ERROR')).toBe('ERROR');
      });
    });

    describe('Unknown status handling', () => {
      it('should map unknown status to ERROR', () => {
        expect(mapMasterStatusToDb('unknown')).toBe('ERROR');
        expect(mapMasterStatusToDb('invalid')).toBe('ERROR');
        expect(mapMasterStatusToDb('random_status')).toBe('ERROR');
      });

      it('should map empty string to ERROR', () => {
        expect(mapMasterStatusToDb('')).toBe('ERROR');
      });
    });
  });

  describe('isValidDbStatus', () => {
    it('should return true for valid DB status', () => {
      expect(isValidDbStatus('CREATED')).toBe(true);
      expect(isValidDbStatus('PENDING')).toBe(true);
      expect(isValidDbStatus('QUEUED')).toBe(true);
      expect(isValidDbStatus('SCHEDULED')).toBe(true);
      expect(isValidDbStatus('RUNNING')).toBe(true);
      expect(isValidDbStatus('TERMINATED')).toBe(true);
      expect(isValidDbStatus('COMPLETED')).toBe(true);
      expect(isValidDbStatus('FAILED')).toBe(true);
      expect(isValidDbStatus('CANCELLED')).toBe(true);
      expect(isValidDbStatus('ERROR')).toBe(true);
    });

    it('should return true for lowercase valid status', () => {
      expect(isValidDbStatus('created')).toBe(true);
      expect(isValidDbStatus('running')).toBe(true);
      expect(isValidDbStatus('completed')).toBe(true);
    });

    it('should return false for invalid status', () => {
      expect(isValidDbStatus('unknown')).toBe(false);
      expect(isValidDbStatus('invalid')).toBe(false);
      expect(isValidDbStatus('pending_extra')).toBe(false);
    });
  });

  describe('getMasterStatusMapping', () => {
    it('should return the complete mapping', () => {
      const mapping = getMasterStatusMapping();

      expect(mapping).toEqual({
        pending: 'PENDING',
        assigned: 'SCHEDULED',
        running: 'RUNNING',
        paused: 'QUEUED',
        completed: 'COMPLETED',
        failed: 'FAILED',
        cancelled: 'CANCELLED',
        expired: 'ERROR',
      });
    });

    it('should return a copy of the mapping', () => {
      const mapping1 = getMasterStatusMapping();
      const mapping2 = getMasterStatusMapping();

      expect(mapping1).not.toBe(mapping2);
      expect(mapping1).toEqual(mapping2);
    });
  });
});
