from flask_mail import Mail, Message
from datetime import datetime

mail = Mail()

def send_registration_email(employee_name, employee_email, employee_id):
    """
    Send welcome email after successful registration
    """
    try:
        msg = Message(
            subject='✅ Employee Registration Successful',
            recipients=[employee_email],
            html=f"""
            <html>
                <body style="font-family: Arial, sans-serif; background-color: #f5f5f5; padding: 20px;">
                    <div style="max-width: 600px; margin: 0 auto; background-color: white; padding: 30px; border-radius: 10px; box-shadow: 0 2px 10px rgba(0,0,0,0.1);">
                        <h2 style="color: #667eea; margin-bottom: 20px;">Welcome to the Attendance System!</h2>
                        
                        <p style="color: #333; font-size: 16px; line-height: 1.6;">
                            Dear <strong>{employee_name}</strong>,
                        </p>
                        
                        <p style="color: #333; font-size: 16px; line-height: 1.6;">
                            🎉 You have been successfully registered in the Face Recognition Attendance System!
                        </p>
                        
                        <div style="background-color: #f9f9f9; padding: 15px; border-left: 4px solid #667eea; margin: 20px 0; border-radius: 4px;">
                            <p style="color: #333; margin: 8px 0;"><strong>Registration Details:</strong></p>
                            <p style="color: #666; margin: 5px 0;">📛 Name: {employee_name}</p>
                            <p style="color: #666; margin: 5px 0;">🆔 Employee ID: {employee_id}</p>
                            <p style="color: #666; margin: 5px 0;">📧 Email: {employee_email}</p>
                            <p style="color: #666; margin: 5px 0;">⏰ Registration Time: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}</p>
                        </div>
                        
                        <p style="color: #333; font-size: 16px; line-height: 1.6;">
                            Your face has been successfully encoded and stored in our secure system. 
                            You can now use the Face Recognition system to mark your attendance.
                        </p>
                        
                        <p style="color: #333; font-size: 16px; line-height: 1.6;">
                            <strong>How to use:</strong><br>
                            1. Go to the "Mark Attendance" section<br>
                            2. Allow camera access when prompted<br>
                            3. Position your face in front of the camera<br>
                            4. Your attendance will be recorded automatically
                        </p>
                        
                        <div style="background-color: #e8f5e9; padding: 15px; border-radius: 4px; margin: 20px 0;">
                            <p style="color: #2e7d32; margin: 0;">
                                ✅ <strong>Registration Status: Active</strong>
                            </p>
                        </div>
                        
                        <p style="color: #666; font-size: 14px; line-height: 1.6;">
                            If you have any questions or issues, please contact your administrator.
                        </p>
                        
                        <p style="color: #999; font-size: 12px; margin-top: 30px; border-top: 1px solid #eee; padding-top: 20px;">
                            This is an automated email from the Attendance System. Please do not reply to this email.
                        </p>
                    </div>
                </body>
            </html>
            """
        )
        mail.send(msg)
        print(f"✅ Registration email sent to {employee_email}")
        return True
    except Exception as e:
        print(f"❌ Error sending registration email to {employee_email}: {str(e)}")
        return False


def send_attendance_email(employee_name, employee_email, attendance_type='check-in'):
    """
    Send attendance notification email
    """
    try:
        time_str = datetime.now().strftime('%Y-%m-%d %H:%M:%S')
        emoji = '🔓' if attendance_type.lower() == 'check-in' else '🔐'
        action_text = 'checked in' if attendance_type.lower() == 'check-in' else 'checked out'
        
        msg = Message(
            subject=f'{emoji} Attendance {action_text.title()} - {datetime.now().strftime("%Y-%m-%d")}',
            recipients=[employee_email],
            html=f"""
            <html>
                <body style="font-family: Arial, sans-serif; background-color: #f5f5f5; padding: 20px;">
                    <div style="max-width: 600px; margin: 0 auto; background-color: white; padding: 30px; border-radius: 10px; box-shadow: 0 2px 10px rgba(0,0,0,0.1);">
                        <h2 style="color: #667eea; margin-bottom: 20px;">{emoji} Attendance {action_text.title()}</h2>
                        
                        <p style="color: #333; font-size: 16px; line-height: 1.6;">
                            Dear <strong>{employee_name}</strong>,
                        </p>
                        
                        <p style="color: #333; font-size: 16px; line-height: 1.6;">
                            Your attendance has been recorded successfully!
                        </p>
                        
                        
                        <div style="background-color: #f0f7ff; padding: 20px; border-left: 4px solid #667eea; margin: 20px 0; border-radius: 4px;">
                            <p style="color: #333; margin: 8px 0;"><strong>Attendance Details:</strong></p>
                            <p style="color: #666; margin: 5px 0;">👤 Name: {employee_name}</p>
                            <p style="color: #666; margin: 5px 0;">⏰ {action_text.title()} Time: {time_str}</p>
                            <p style="color: #666; margin: 5px 0;">✔ Status: Present</p>
                            <p style="color: #666; margin: 5px 0;">📍 Method: Face Recognition</p>
                        </div>
                        
                        <div style="background-color: #e8f5e9; padding: 15px; border-radius: 4px; margin: 20px 0;">
                            <p style="color: #2e7d32; margin: 0;">
                                ✅ <strong>Attendance Recorded Successfully</strong>
                            </p>
                        </div>
                        
                        <p style="color: #999; font-size: 12px; margin-top: 30px; border-top: 1px solid #eee; padding-top: 20px;">
                            This is an automated email from the Attendance System. Please do not reply to this email.
                        </p>
                    </div>
                </body>
            </html>
            """
        )
        mail.send(msg)
        print(f"✅ Attendance email sent to {employee_email}")
        return True
    except Exception as e:
        print(f"❌ Error sending attendance email to {employee_email}: {str(e)}")
        return False

