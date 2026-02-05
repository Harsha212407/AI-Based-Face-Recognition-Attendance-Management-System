import React, { useState, useEffect, useCallback } from 'react';
import {
  Card,
  CardContent,
  Typography,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  TextField,
  MenuItem,
  Box,
  CircularProgress,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogContentText,
  DialogActions,
  Alert,
  Tabs,
  Tab,
} from '@mui/material';
import DeleteIcon from '@mui/icons-material/Delete';
import { getAttendance, getEmployees } from '../services/api';

function AttendanceList() {
  const [attendance, setAttendance] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [filterEmployeeId, setFilterEmployeeId] = useState('');
  const [loading, setLoading] = useState(true);
  const [tabValue, setTabValue] = useState(0);
  const [deleteDialog, setDeleteDialog] = useState({ open: false, employee: null });
  const [message, setMessage] = useState({ type: '', text: '' });

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [attendanceData, employeesData] = await Promise.all([
        getAttendance(filterEmployeeId ? { employee_id: filterEmployeeId } : {}),
        getEmployees(),
      ]);
      setAttendance(attendanceData.attendance);
      setEmployees(employeesData.employees);
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  }, [filterEmployeeId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleDeleteClick = (employee) => {
    setDeleteDialog({ open: true, employee });
  };

  const handleDeleteConfirm = async () => {
    try {
      const employee = deleteDialog.employee;
      
      // Call delete endpoint
      const response = await fetch(
        `http://localhost:5001/api/employees/${employee.id}`,
        { method: 'DELETE' }
      );
      
      if (!response.ok) throw new Error('Failed to delete');
      
      setMessage({
        type: 'success',
        text: `${employee.name} deleted successfully!`,
      });
      
      setDeleteDialog({ open: false, employee: null });
      
      // Reload data
      setTimeout(() => {
        loadData();
      }, 500);
    } catch (error) {
      setMessage({
        type: 'error',
        text: 'Failed to delete employee',
      });
    }
  };

  const handleDeleteCancel = () => {
    setDeleteDialog({ open: false, employee: null });
  };

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Card
      sx={{
        background: 'linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%)',
        borderRadius: '12px',
        boxShadow: '0 8px 32px rgba(31, 38, 135, 0.2)',
        border: 'none',
      }}
    >
      <CardContent sx={{ p: 4 }}>
        <Typography
          variant="h4"
          gutterBottom
          sx={{
            fontWeight: 'bold',
            color: '#1e3c72',
            mb: 3,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 1,
          }}
        >
          📊 Attendance & Employees
        </Typography>

        {message.text && (
          <Alert severity={message.type} sx={{ mb: 2 }}>
            {message.text}
          </Alert>
        )}

        <Tabs
          value={tabValue}
          onChange={(e, newValue) => setTabValue(newValue)}
          sx={{
            mb: 3,
            '& .MuiTabs-indicator': {
              backgroundColor: '#667eea',
              height: 4,
            },
            '& .MuiTab-root': {
              textTransform: 'none',
              fontWeight: 'bold',
              color: '#666',
              '&.Mui-selected': {
                color: '#667eea',
              },
            },
          }}
        >
          <Tab label="📋 Attendance Records" />
          <Tab label="👥 Manage Employees" />
        </Tabs>

        {tabValue === 0 && (
          <Box>
            <Box sx={{ mb: 2 }}>
              <TextField
                select
                label="Filter by Employee"
                value={filterEmployeeId}
                onChange={(e) => setFilterEmployeeId(e.target.value)}
                fullWidth
                sx={{ mb: 2 }}
              >
                <MenuItem value="">All Employees</MenuItem>
                {employees.map((emp) => (
                  <MenuItem key={emp.id} value={emp.id}>
                    {emp.name} ({emp.employee_id})
                  </MenuItem>
                ))}
              </TextField>
            </Box>

            <TableContainer component={Paper}>
              <Table>
                <TableHead>
                  <TableRow sx={{ backgroundColor: '#f5f5f5' }}>
                    <TableCell sx={{ fontWeight: 'bold' }}>Employee Name</TableCell>
                    <TableCell sx={{ fontWeight: 'bold' }}>Employee ID</TableCell>
                    <TableCell sx={{ fontWeight: 'bold' }}>Date</TableCell>
                    <TableCell sx={{ fontWeight: 'bold' }}>Check In</TableCell>
                    <TableCell sx={{ fontWeight: 'bold' }}>Check Out</TableCell>
                    <TableCell sx={{ fontWeight: 'bold' }}>Status</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {attendance.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} align="center" sx={{ py: 3 }}>
                        No attendance records found
                      </TableCell>
                    </TableRow>
                  ) : (
                    attendance.map((record) => (
                      <TableRow key={record.id} hover>
                        <TableCell>{record.employee_name}</TableCell>
                        <TableCell>{record.employee_id}</TableCell>
                        <TableCell>
                          {new Date(record.date).toLocaleDateString()}
                        </TableCell>
                        <TableCell>
                          {record.check_in_time
                            ? new Date(record.check_in_time).toLocaleTimeString()
                            : '-'}
                        </TableCell>
                        <TableCell>
                          {record.check_out_time
                            ? new Date(record.check_out_time).toLocaleTimeString()
                            : '-'}
                        </TableCell>
                        <TableCell>{record.status}</TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </TableContainer>
          </Box>
        )}

        {tabValue === 1 && (
          <TableContainer component={Paper}>
            <Table>
              <TableHead>
                <TableRow sx={{ backgroundColor: '#f5f5f5' }}>
                  <TableCell sx={{ fontWeight: 'bold' }}>Name</TableCell>
                  <TableCell sx={{ fontWeight: 'bold' }}>Email</TableCell>
                  <TableCell sx={{ fontWeight: 'bold' }}>Employee ID</TableCell>
                  <TableCell sx={{ fontWeight: 'bold' }}>Registered</TableCell>
                  <TableCell sx={{ fontWeight: 'bold', textAlign: 'center' }}>
                    Actions
                  </TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {employees.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} align="center" sx={{ py: 3 }}>
                      No employees registered
                    </TableCell>
                  </TableRow>
                ) : (
                  employees.map((emp) => (
                    <TableRow key={emp.id} hover>
                      <TableCell>{emp.name}</TableCell>
                      <TableCell>{emp.email}</TableCell>
                      <TableCell>{emp.employee_id}</TableCell>
                      <TableCell>
                        {new Date(emp.created_at).toLocaleDateString()}
                      </TableCell>
                      <TableCell align="center">
                        <Button
                          variant="outlined"
                          color="error"
                          size="small"
                          startIcon={<DeleteIcon />}
                          onClick={() => handleDeleteClick(emp)}
                          sx={{
                            borderColor: '#ff6b6b',
                            color: '#ff6b6b',
                            fontWeight: 'bold',
                            '&:hover': {
                              borderColor: '#ff5252',
                              backgroundColor: 'rgba(255, 107, 107, 0.05)',
                            },
                          }}
                        >
                          Delete
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </CardContent>

      {/* Delete Confirmation Dialog */}
      <Dialog
        open={deleteDialog.open}
        onClose={handleDeleteCancel}
        PaperProps={{
          sx: {
            borderRadius: '12px',
          },
        }}
      >
        <DialogTitle sx={{ fontWeight: 'bold', color: '#1e3c72' }}>
          ⚠️ Delete Employee
        </DialogTitle>
        <DialogContent>
          <DialogContentText>
            Are you sure you want to delete{' '}
            <strong>{deleteDialog.employee?.name}</strong> (ID:{' '}
            {deleteDialog.employee?.employee_id})?
          </DialogContentText>
          <DialogContentText sx={{ mt: 2, color: '#ff6b6b', fontWeight: 'bold' }}>
            ⚠️ This will also delete all attendance records for this employee!
          </DialogContentText>
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button
            onClick={handleDeleteCancel}
            variant="outlined"
            sx={{
              borderColor: '#667eea',
              color: '#667eea',
              fontWeight: 'bold',
            }}
          >
            Cancel
          </Button>
          <Button
            onClick={handleDeleteConfirm}
            variant="contained"
            sx={{
              background: 'linear-gradient(135deg, #ff6b6b 0%, #ff5252 100%)',
              fontWeight: 'bold',
              '&:hover': {
                background: 'linear-gradient(135deg, #ff5252 0%, #ff3b3b 100%)',
              },
            }}
          >
            Delete
          </Button>
        </DialogActions>
      </Dialog>
    </Card>
  );
}

export default AttendanceList;