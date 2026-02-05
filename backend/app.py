from flask import Flask, request, jsonify
from flask_cors import CORS
from datetime import datetime, date
from models import db, Employee, Attendance
from face_recognition_service import FaceRecognitionService
from email_service import mail, send_registration_email, send_attendance_email
from config import Config
import os
import json

app = Flask(__name__)
app.config.from_object(Config)
CORS(app)

db.init_app(app)
mail.init_app(app)

# Create uploads directory
os.makedirs(app.config['UPLOAD_FOLDER'], exist_ok=True)

face_service = FaceRecognitionService()

@app.route('/api/health', methods=['GET'])
def health_check():
    return jsonify({'status': 'healthy', 'message': 'API is running'})

@app.route('/api/register', methods=['POST'])
def register_employee():
    try:
        data = request.form
        file = request.files.get('image')
        
        if not file:
            return jsonify({'error': 'No image provided'}), 400
        
        name = data.get('name')
        email = data.get('email')
        employee_id = data.get('employee_id')
        
        if not all([name, email, employee_id]):
            return jsonify({'error': 'Missing required fields'}), 400
        
        # Check if employee already exists
        if Employee.query.filter_by(employee_id=employee_id).first():
            return jsonify({'error': 'Employee ID already exists'}), 400
        
        if Employee.query.filter_by(email=email).first():
            return jsonify({'error': 'Email already exists'}), 400
        
        # Read image data
        image_data = file.read()
        
        # Encode face
        encoding, error = face_service.encode_face(image_data)
        
        if error:
            return jsonify({'error': error}), 400
        
        # Create employee
        employee = Employee(
            name=name,
            email=email,
            employee_id=employee_id,
            face_encoding=json.dumps(encoding)
        )
        
        db.session.add(employee)
        db.session.commit()
        
        # Send registration confirmation email
        send_registration_email(name, email, employee_id)
        
        return jsonify({
            'message': 'Employee registered successfully',
            'employee': employee.to_dict()
        }), 201
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500

@app.route('/api/recognize', methods=['POST'])
def recognize_face():
    try:
        file = request.files.get('image')
        
        if not file:
            return jsonify({'error': 'No image provided'}), 400
        
        image_data = file.read()
        print(f"[RECOGNIZE] Received image: {file.filename}, size: {len(image_data)} bytes")
        
        # Get all employees with their encodings
        employees = Employee.query.all()
        known_encodings = {}
        
        for emp in employees:
            if not emp.face_encoding:
                print(f"[RECOGNIZE] Warning: Employee {emp.id} ({emp.name}) has no face encoding")
                continue
            encoding = json.loads(emp.face_encoding)
            known_encodings[emp.id] = encoding
        
        print(f"[RECOGNIZE] Found {len(known_encodings)} employees with face encodings")
        
        if not known_encodings:
            print("[RECOGNIZE] ERROR: No employees registered with face encodings")
            return jsonify({'error': 'No employees registered'}), 400
        
        # Recognize face
        employee_id, distance, error = face_service.recognize_face(image_data, known_encodings)
        
        print(f"[RECOGNIZE] Result - ID: {employee_id}, Distance: {distance}, Error: {error}")
        
        if error:
            return jsonify({'error': error}), 400
        
        if not employee_id:
            return jsonify({'error': 'Face not recognized'}), 404
        
        employee = Employee.query.get(employee_id)
        
        # Check if attendance already marked today
        today = date.today()
        existing_attendance = Attendance.query.filter_by(
            employee_id=employee_id,
            date=today
        ).first()
        
        if existing_attendance:
            # Update check-out time if checking out
            if not existing_attendance.check_out_time:
                existing_attendance.check_out_time = datetime.utcnow()
                db.session.commit()
                
                # Send check-out email
                send_attendance_email(employee.name, employee.email, 'check-out')
                
                return jsonify({
                    'message': 'Check-out recorded',
                    'employee': employee.to_dict(),
                    'attendance': existing_attendance.to_dict()
                }), 200
            else:
                return jsonify({
                    'message': 'Attendance already marked for today',
                    'employee': employee.to_dict(),
                    'attendance': existing_attendance.to_dict()
                }), 200
        
        # Create new attendance record
        attendance = Attendance(
            employee_id=employee_id,
            check_in_time=datetime.utcnow(),
            date=today,
            status='present'
        )
        
        db.session.add(attendance)
        db.session.commit()
        
        # Send check-in email
        send_attendance_email(employee.name, employee.email, 'check-in')
        
        return jsonify({
            'message': 'Check-in recorded successfully',
            'employee': employee.to_dict(),
            'attendance': attendance.to_dict()
        }), 201
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500

@app.route('/api/employees', methods=['GET'])
def get_employees():
    try:
        employees = Employee.query.all()
        return jsonify({
            'employees': [emp.to_dict() for emp in employees]
        }), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/employees/<int:employee_id>', methods=['DELETE'])
def delete_employee(employee_id):
    try:
        employee = Employee.query.get(employee_id)
        
        if not employee:
            return jsonify({'error': 'Employee not found'}), 404
        
        # Delete associated attendance records
        Attendance.query.filter_by(employee_id=employee_id).delete()
        
        # Delete employee
        db.session.delete(employee)
        db.session.commit()
        
        return jsonify({
            'message': f'Employee {employee.name} and their attendance records deleted successfully'
        }), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500

@app.route('/api/attendance', methods=['GET'])
def get_attendance():
    try:
        employee_id = request.args.get('employee_id')
        start_date = request.args.get('start_date')
        end_date = request.args.get('end_date')
        
        query = Attendance.query
        
        if employee_id:
            query = query.filter_by(employee_id=employee_id)
        
        if start_date:
            query = query.filter(Attendance.date >= datetime.fromisoformat(start_date).date())
        
        if end_date:
            query = query.filter(Attendance.date <= datetime.fromisoformat(end_date).date())
        
        attendance_records = query.order_by(Attendance.date.desc()).all()
        
        return jsonify({
            'attendance': [record.to_dict() for record in attendance_records]
        }), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/attendance/<int:employee_id>', methods=['GET'])
def get_employee_attendance(employee_id):
    try:
        attendance_records = Attendance.query.filter_by(
            employee_id=employee_id
        ).order_by(Attendance.date.desc()).all()
        
        return jsonify({
            'attendance': [record.to_dict() for record in attendance_records]
        }), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

if __name__ == '__main__':
    with app.app_context():
        db.create_all()
    app.run(debug=True, host='0.0.0.0', port=5001)