import React, { useEffect, useState } from 'react';
import {
  Alert,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControl,
  InputLabel,
  MenuItem,
  Select,
  Typography,
} from '@mui/material';
import { useAppDispatch, useAppSelector } from '../../state/hooks';
import { fetchOrganizations, Organization } from '../../api/organizationApi';
import { updateUploadedDatasetOrganizationAuthenticated } from '../../api/api';
import { getUploadedDataset } from '../../state/uploadedDataset/actions/uploaded-dataset.action';

interface LinkOrganizationDialogProps {
  open: boolean;
  datasetId: string;
  currentOrganization: {
    id: string;
    name: string;
    logo?: string | null;
  } | null;
  onClose: () => void;
}

export default function LinkOrganizationDialog({
  open,
  datasetId,
  currentOrganization,
  onClose,
}: LinkOrganizationDialogProps) {
  const dispatch = useAppDispatch();
  const token = useAppSelector((state) => state.auth.token);

  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [selectedOrganizationId, setSelectedOrganizationId] = useState('');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;

    setSelectedOrganizationId(currentOrganization?.id ?? '');
    setError(null);

    const loadOrganizations = async () => {
      try {
        setLoading(true);
        const result = await fetchOrganizations(String(token));
        setOrganizations(result);
      } catch (e) {
        setError(
          e instanceof Error
            ? e.message
            : 'Unable to load the organization list.'
        );
      } finally {
        setLoading(false);
      }
    };

    loadOrganizations();
  }, [open, currentOrganization?.id, token]);

  const save = async (organizationId: string | null) => {
    try {
      setSaving(true);
      setError(null);

      await updateUploadedDatasetOrganizationAuthenticated(
        String(token),
        datasetId,
        organizationId
      );

      await dispatch(getUploadedDataset(datasetId));
      onClose();
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : 'Unable to update the dataset organization.'
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={saving ? undefined : onClose}
      fullWidth
      maxWidth="sm"
    >
      <DialogTitle>Link/Unlink Organization</DialogTitle>
      <DialogContent>
        <Typography variant="body2" sx={{ mb: 2 }}>
          Select an organization to link to this approved dataset.
        </Typography>

        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}

        {loading ? (
          <CircularProgress size={28} />
        ) : (
          <FormControl fullWidth>
            <InputLabel id="dataset-organization-label">
              Organization
            </InputLabel>
            <Select
              labelId="dataset-organization-label"
              value={selectedOrganizationId}
              label="Organization"
              onChange={(event) =>
                setSelectedOrganizationId(event.target.value)
              }
              disabled={saving}
            >
              <MenuItem value="">
                <em>No organization selected</em>
              </MenuItem>
              {organizations.map((organization) => (
                <MenuItem key={organization.id} value={organization.id}>
                  {organization.name}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        )}

        {currentOrganization && (
          <Typography variant="body2" sx={{ mt: 2 }}>
            Currently linked to: <strong>{currentOrganization.name}</strong>
          </Typography>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={saving}>
          Cancel
        </Button>
        {currentOrganization && (
          <Button
            color="error"
            onClick={() => save(null)}
            disabled={saving || loading}
          >
            Unlink
          </Button>
        )}
        <Button
          variant="contained"
          onClick={() => save(selectedOrganizationId || null)}
          disabled={
            saving ||
            loading ||
            !selectedOrganizationId ||
            selectedOrganizationId === currentOrganization?.id
          }
        >
          {saving ? 'Saving...' : 'Save'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
