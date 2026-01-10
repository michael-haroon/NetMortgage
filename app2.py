
from flask import Flask, render_template_string, request
import requests

app = Flask(__name__)

PROPERTY_API_KEY = "your_propertyapi_key_here"
GOOGLE_API_KEY = "your_google_places_api_key_here"

html_template = """
<!DOCTYPE html>
<html>
<head>
    <title>Property Lookup</title>
    <script src="https://maps.googleapis.com/maps/api/js?key={{ google_api_key }}&libraries=places"></script>
    <script>
        function initAutocomplete() {
            var input = document.getElementById('address');
            var autocomplete = new google.maps.places.Autocomplete(input, {
                types: ['address'],
                componentRestrictions: { country: 'us' }
            });
        }
        google.maps.event.addDomListener(window, 'load', initAutocomplete);
    </script>
</head>
<body>
    <h1>Enter a Property Address</h1>
    <form method="POST">
        <input type="text" id="address" name="address" placeholder="123 Main St, City, State" style="width:300px;" required>
        <button type="submit">Search</button>
    </form>
    {% if property_data %}
        <h2>Property Details</h2>
        <p><strong>Address:</strong> {{ property_data.get('address') }}</p>
        <p><strong>MLS Number:</strong> {{ property_data.get('mlsNumber', 'N/A') }}</p>
        <p><strong>Listing Price:</strong> ${{ property_data.get('lastSalePrice', 'N/A') }}</p>
        <p><strong>Beds:</strong> {{ property_data.get('bedrooms', 'N/A') }}</p>
        <p><strong>Baths:</strong> {{ property_data.get('bathrooms', 'N/A') }}</p>
        <p><strong>Year Built:</strong> {{ property_data.get('yearBuilt', 'N/A') }}</p>
    {% endif %}
</body>
</html>
"""

@app.route('/', methods=['GET', 'POST'])
def home():
    property_data = None
    if request.method == 'POST':
        address = request.form['address']
        url = "https://propertyapi.co/api/v1/property/detail"
        params = {"address": address}
        headers = {"Authorization": f"Bearer {PROPERTY_API_KEY}"}
        response = requests.get(url, headers=headers, params=params)
        if response.status_code == 200:
            property_data = response.json()
    return render_template_string(html_template, property_data=property_data, google_api_key=GOOGLE_API_KEY)

if __name__ == '__main__':
    app.run(debug=True)