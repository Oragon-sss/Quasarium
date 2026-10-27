// Small-Body Satellites
// AngularJS code

var app = angular.module('sbSats', ['ui.bootstrap', 'ngSanitize']);
app.config( function($interpolateProvider) {
  $interpolateProvider.startSymbol('[[');
  $interpolateProvider.endSymbol(']]');
});

//==================================================================================================
// Controller:
app.controller('sbSatsCtrl', function ($scope, $sce, $http) {
  //console.log('Enter Controller');
  var API_URL = 'https://ssd-api.jpl.nasa.gov/sb_sat.api';

  // Default API parameters:
  var params = {
    "www": '1',
    "fullname": '1',
    "class": '1',
    "orb": true,
  };

  // Initialize the scope:
  $scope.show = {
    "elem": false,
    "phys": false,
  };
  $scope.confirmed = 'all';

  // Set satellite phys_par DataTable row value:
  var setPhysParCell = function(data, key) {
    //if ( data[key] === undefined ) return null;
    if ( data[key]['value'] == null ) return null;
    var str = data[key].value;
    if ( data[key].sigma != null ) {
      if ( / /.test(data[key].sigma) ) str += '<br/>';
      str += ' &pm; ' + data[key].sigma;
    }
    return str;
  };
  var setPhysParData = function(data, key, row, index) {
    if ( data[key] !== undefined ) {
      row[index] = setPhysParCell(data, key);
      if ( data[key].ref !== undefined ) row[index+1] = data[key].ref;
      if ( data[key].notes !== undefined ) row[index+2] = data[key].notes;
    }
  };

  // Build DataTable:
  var buildTable = function (show) {
    //console.log('buildTable(show):',show);
    table = $('#sb_sats').DataTable({
      "ajax": {
        "url": API_URL,
        "cache": true,
        "dataType": "json",
        "data": function( params ) {
          params["www"] = '1';
          params["fullname"] = '1';
          params["class"] = '1';
          params["orb"] = '1';
          params["phys-par"] = '1';
          params["confirmed"] = $scope.confirmed;
        },
        "dataSrc": function( json ) {
          //console.log('DEBUG: json.data:',json.data);
          if ( json.count < 1 ) return [];
          var tData = [];
          $.each(json.data, function(index, rec) {
            //console.log('DEBUG: rec:',rec);
            var tRow = [];
            for (var i=0; i<=29; i++) { tRow.push(null); }
            tRow[0] = rec.sat.id;
            tRow[1] = rec.sat.pdes;
            tRow[2] = rec.sat.fullname;
            tRow[3] = rec.sat.class_name;
            tRow[4] = rec.sat.sat_fullname;
            if ( rec.sat.prov_year === null ) { tRow[5] = '<em>unknown</em>'; }
            else { tRow[5] = rec.sat.prov_year; }
            tRow[6] = rec.sat.ref;
            if ( rec.sat.confirmed == 'N' ) {
              tRow[7] = '[unconfirmed]';
              if ( rec.sat.notes !== null ) {
                tRow[7] += ' ' + rec.sat.notes;
              }
            }
            else { tRow[7] = rec.sat.notes; }
            if ( rec.orbit !== undefined ) {
              tRow[8]  = rec.orbit.oid;
              tRow[9]  = rec.orbit.e;
              tRow[10] = rec.orbit.a;
              tRow[11] = rec.orbit.per;
              tRow[12] = rec.orbit.a_D;
              tRow[13] = rec.orbit.ref;
              tRow[14] = rec.orbit.notes;
            }
            if ( rec.phys_par !== undefined ) {
              //tRow[15] = setPhysParCell(rec.phys_par, "diameter");
              //if ( rec.phys_par.diameter.ref !== undefined ) tRow[16] = rec.phys_par.diameter.ref;
              //if ( rec.phys_par.diameter.notes !== undefined ) tRow[17] = rec.phys_par.diameter.notes;
              setPhysParData(rec.phys_par, "diameter", tRow, 15);
              setPhysParData(rec.phys_par, "extent", tRow, 18);
              setPhysParData(rec.phys_par, "rot_per", tRow, 21);
              setPhysParData(rec.phys_par, "GM", tRow, 24);
              setPhysParData(rec.phys_par, "density", tRow, 27);
              //tRow[21] = setPhysParCell(rec.phys_par, "rot_per");
              //tRow[22] = setPhysParCell(rec.phys_par, "GM");
              //tRow[23] = setPhysParCell(rec.phys_par, "density");
            }
            tData.push(tRow);
          });
          //console.log('DEBUG: tData:',tData);
          return tData;
        },
        "error": function(xhr, status, error) {
          ssdHandleAPIError(xhr, status, error, $('#sb_sats_wrapper'));
        }
      },
      "lengthMenu": [ [ 10, 25, 50, -1 ], [10, 25, 50, "all"] ],
      "scrollX": true,
      // NOTE: responsive seems to break in combination with scrollX
      //"responsive": true,
      "processing": true,
      "language": {
        "processing": '<i class="fa fa-spinner fa-spin fa-4x fa-fw"></i><span class="sr-only">Loading...</span>'
      },
      "order": [[ 2, "asc" ]],
      "columns": [
        { data: 0 },   // id [PB] (hidden)
        { data: 1 },   // pdes [PB] (hidden)
        { data: 2 },   // sat.fullname [PB]
        { data: 3 },   // sat.class_name [PB]
        { data: 4 },   // sat.sat_fullname
        { data: 5 },   // sat.prov_year
        { data: 6 },   // sat.ref
        { data: 7 },   // sat.notes
        { data: 8 },   // orbit.oid (hidden)
        { data: 9 },   // orbit.e
        { data: 10 },  // orbit.a
        { data: 11 },  // orbit.per
        { data: 12 },  // orbit.a_D
        { data: 13 },  // orbit.ref
        { data: 14 },  // orbit.notes
        { data: 15 },  // diameter (value and sigma)
        { data: 16 },  // diameter (ref)
        { data: 17 },  // diameter (notes)
        { data: 18 },  // extent (value and sigma)
        { data: 19 },  // extent (ref)
        { data: 20 },  // extent (notes)
        { data: 21 },  // rot_per (value and sigma)
        { data: 22 },  // rot_per (ref)
        { data: 23 },  // rot_per (notes)
        { data: 24 },  // GM (value and sigma)
        { data: 25 },  // GM (ref)
        { data: 26 },  // GM (notes)
        { data: 27 },  // density (value and sigma)
        { data: 28 },  // density (ref)
        { data: 29 },  // density (notes)
      ],
      "columnDefs": [
        {
          // Hidden columns:
          "targets": [0,1,8],
          "visible": false,
          "searchable": false,
        },
        {
          // Columns requiring nowrap:
          "targets": [2,4,15,18,21,24,27],
          "className": "dt-body-nowrap",
        },
        //{
        //  // Columns not orderable:
        //  "targets": [4,6,7,16,17],
        //  "orderable": false,
        //},
        {
          "targets": [2],
          "orderData": 0,
          "render": function( data, type, row ) {
            if ( type === 'display' ) {
              var url = '/tools/sbdb_lookup.html#/?sstr=' + escape(row[1]) + '&view=S';
              return '<a href="' + url + '">' + data + '</a>';
            }
            return data;
          }
        },
        {
          "targets": [4],
          "render": function( data, type, row ) {
            if ( type === 'display' && data === null ) {
              return '<i>undesignated</i>';
            }
            return data;
          }
        },
        {
          "targets": [9,10,11,12,13,14],
          "visible": false,
          "searchable": false,
        },
        {
          "targets": [15,16,17,18,19,20,21,22,23,24,25,26,27,28,29],
          "visible": false,
          "searchable": false,
        },
      ],
      "conditionalPaging": true
    });
  };

  // Enable DataTable:
  //angular.element(document).ready(function () {
  $(document).ready(function () {
    buildTable($scope.show);
  });

  // Update DataTable:
  $scope.updateTable = function () {
    console.log('updateTable: show (elem/phys):',$scope.show);
    var table = $('#sb_sats').DataTable();
    table.columns([9,10,11,12,13,14]).visible($scope.show.elem);
    table.columns([15,16,17,18,19,20,21,22,23,24,25,26,27,28,29]).visible($scope.show.phys);
    table.columns.adjust();
    // NOTE: DataTables does NOT provide an API to change the column "searchable" setting!
  };
  //console.log('DEBUG: scope:',$scope);

  // Handle a change in the confirmed-satellite filter selection:
  $scope.filterByConfirmed = function() {
    //console.log('enter filterByConfirmed; confirmed='+$scope.confirmed);
    var table = $('#sb_sats').DataTable();
    table.ajax.reload();
  };

});

//==================================================================================================
// Directives:
app.directive('extraFieldsCheckbox', function () {
  return {
    restrict: 'A',
    scope: {
      label: '@',
      tip: '@',
      model: '=',
      update: '&'
    },
    templateUrl: 'template/extra_fields_checkbox.html'
  };
});

// THIS SHOULD BE COMMON (NOT HERE):
app.directive('ssdThTip', function ($sce) {
  return {
    scope: {
      ssdThTip: '@',
      label: '@',
      units: '@'
    },
    //transclude: true,
    templateUrl: '/sb/template/ssd_th_tip.html'
  };
});


//==================================================================================================
